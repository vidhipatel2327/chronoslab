"""Neural network training and recursive forecasting."""

import copy

import numpy as np
import torch
from sklearn.preprocessing import StandardScaler
from torch import nn
from torch.utils.data import DataLoader, TensorDataset

from chronoslab.core.exceptions import ForecastingError
from chronoslab.deep_learning.device import resolve_device
from chronoslab.deep_learning.networks import create_network
from chronoslab.deep_learning.schemas import DeepLearningConfig
from chronoslab.deep_learning.sequences import create_sequences
from chronoslab.forecasting.base import BaseForecaster
from chronoslab.forecasting.schemas import ForecastConfig


class DeepLearningForecaster(BaseForecaster):
    """Train and evaluate neural forecasting networks."""

    def __init__(
        self,
        model_config: DeepLearningConfig | None = None,
        config: ForecastConfig | None = None,
    ) -> None:
        super().__init__(config)

        self.model_config = model_config or DeepLearningConfig()

        self.model_name = self.model_config.model

        self.device = resolve_device(self.model_config.device)

        self.scaler = StandardScaler()
        self.model = None

        self.training_history = []
        self.best_epoch = 0
        self.best_validation_loss = float("inf")

        self.parameter_count = 0
        self.stopped_early = False

    def _fit(self, values: np.ndarray) -> None:
        config = self.model_config

        torch.manual_seed(config.random_seed)

        if self.device.type == "cuda":
            torch.cuda.manual_seed_all(config.random_seed)

        if self.device.type == "mps":
            torch.mps.manual_seed(config.random_seed)

        split = int(len(values) * (1 - config.validation_ratio))

        if split < config.lookback + 10:
            raise ForecastingError("Insufficient neural network training data.")

        if len(values) - split < 2:
            raise ForecastingError("Insufficient validation observations.")

        self.scaler = StandardScaler()

        self.scaler.fit(values[:split].reshape(-1, 1))

        scaled = self.scaler.transform(values.reshape(-1, 1)).ravel()

        x, y = create_sequences(scaled, config.lookback)

        boundary = split - config.lookback

        x_train = torch.from_numpy(x[:boundary])
        y_train = torch.from_numpy(y[:boundary])

        x_validation = torch.from_numpy(x[boundary:]).to(self.device)

        y_validation = torch.from_numpy(y[boundary:]).to(self.device)

        generator = torch.Generator()
        generator.manual_seed(config.random_seed)

        loader = DataLoader(
            TensorDataset(x_train, y_train),
            batch_size=config.batch_size,
            shuffle=True,
            generator=generator,
            num_workers=0,
        )

        self.model = create_network(config).to(self.device)

        self.parameter_count = sum(
            parameter.numel() for parameter in self.model.parameters() if parameter.requires_grad
        )

        optimizer = torch.optim.AdamW(
            self.model.parameters(),
            lr=config.learning_rate,
            weight_decay=config.weight_decay,
        )

        scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
            optimizer,
            mode="min",
            factor=0.5,
            patience=max(1, config.patience // 2),
        )

        criterion = nn.MSELoss()

        self.training_history = []
        self.best_validation_loss = float("inf")
        self.best_epoch = 0
        self.stopped_early = False

        best_state = None
        stale_epochs = 0

        for epoch in range(1, config.epochs + 1):
            self.model.train()

            total_loss = 0.0
            observations = 0

            for batch_x, batch_y in loader:
                batch_x = batch_x.to(self.device)
                batch_y = batch_y.to(self.device)

                optimizer.zero_grad(set_to_none=True)

                predictions = self.model(batch_x)
                loss = criterion(predictions, batch_y)

                if not torch.isfinite(loss).item():
                    raise ForecastingError("Non-finite neural training loss.")

                loss.backward()

                nn.utils.clip_grad_norm_(
                    self.model.parameters(),
                    config.gradient_clip,
                )

                optimizer.step()

                total_loss += loss.item() * len(batch_y)

                observations += len(batch_y)

            train_loss = total_loss / observations

            self.model.eval()

            with torch.no_grad():
                validation_loss = criterion(
                    self.model(x_validation),
                    y_validation,
                ).item()

            if not np.isfinite(validation_loss):
                raise ForecastingError("Non-finite validation loss.")

            scheduler.step(validation_loss)

            self.training_history.append(
                {
                    "epoch": epoch,
                    "train_loss": train_loss,
                    "validation_loss": validation_loss,
                    "learning_rate": (optimizer.param_groups[0]["lr"]),
                }
            )

            if validation_loss < self.best_validation_loss - config.min_delta:
                self.best_validation_loss = validation_loss

                self.best_epoch = epoch

                best_state = copy.deepcopy(self.model.state_dict())

                stale_epochs = 0

            else:
                stale_epochs += 1

                if stale_epochs >= config.patience:
                    self.stopped_early = True
                    break

        if best_state is None:
            raise ForecastingError("No valid neural network checkpoint.")

        self.model.load_state_dict(best_state)
        self.model.eval()

    def _predict(self, horizon: int) -> np.ndarray:
        if self.model is None or self.history is None:
            raise ForecastingError("Neural network is not trained.")

        lookback = self.model_config.lookback

        scaled = self.scaler.transform(self.history.to_numpy().reshape(-1, 1)).ravel()

        window = scaled[-lookback:].tolist()
        predictions = []

        self.model.eval()

        with torch.no_grad():
            for _ in range(horizon):
                tensor = torch.tensor(
                    window,
                    dtype=torch.float32,
                    device=self.device,
                ).reshape(1, lookback, 1)

                prediction = float(self.model(tensor).item())

                if not np.isfinite(prediction):
                    raise ForecastingError("Non-finite neural prediction.")

                predictions.append(prediction)

                window.append(prediction)
                window.pop(0)

        return self.scaler.inverse_transform(np.asarray(predictions).reshape(-1, 1)).ravel()

    def forecast(self, horizon=None):
        """Return predictions and neural training metadata."""

        result = super().forecast(horizon)

        result.metadata.update(
            {
                "device": str(self.device),
                "parameters": self.parameter_count,
                "epochs_completed": len(self.training_history),
                "best_epoch": self.best_epoch,
                "best_validation_loss": (self.best_validation_loss),
                "stopped_early": self.stopped_early,
                "lookback": self.model_config.lookback,
            }
        )

        return result

    def training_summary(self) -> dict:
        """Return training diagnostics for visualization."""

        if not self.fitted:
            raise ForecastingError("Train the neural network first.")

        return {
            "model": self.model_name,
            "device": str(self.device),
            "parameters": self.parameter_count,
            "best_epoch": self.best_epoch,
            "best_validation_loss": (self.best_validation_loss),
            "stopped_early": self.stopped_early,
            "history": self.training_history.copy(),
        }
