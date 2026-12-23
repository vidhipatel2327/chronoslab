"""PyTorch neural network architectures for forecasting."""

import torch
from torch import nn

from chronoslab.deep_learning.schemas import DeepLearningConfig


class LSTMNetwork(nn.Module):
    """Long short-term memory forecasting network."""

    def __init__(self, config: DeepLearningConfig):
        super().__init__()

        self.recurrent = nn.LSTM(
            input_size=1,
            hidden_size=config.hidden_size,
            num_layers=config.num_layers,
            batch_first=True,
            dropout=(config.dropout if config.num_layers > 1 else 0.0),
        )

        self.head = nn.Sequential(
            nn.LayerNorm(config.hidden_size),
            nn.Linear(
                config.hidden_size,
                config.hidden_size // 2,
            ),
            nn.GELU(),
            nn.Dropout(config.dropout),
            nn.Linear(config.hidden_size // 2, 1),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        if x.device.type == "cpu":
            # Use the native recurrent implementation for CPU compatibility.
            with torch.backends.mkldnn.flags(enabled=False):
                output, _ = self.recurrent(x)
        else:
            output, _ = self.recurrent(x)

        return self.head(output[:, -1, :]).squeeze(-1)


class GRUNetwork(nn.Module):
    """Gated recurrent unit forecasting network."""

    def __init__(self, config: DeepLearningConfig):
        super().__init__()

        self.recurrent = nn.GRU(
            input_size=1,
            hidden_size=config.hidden_size,
            num_layers=config.num_layers,
            batch_first=True,
            dropout=(config.dropout if config.num_layers > 1 else 0.0),
        )

        self.head = nn.Sequential(
            nn.LayerNorm(config.hidden_size),
            nn.Linear(config.hidden_size, 1),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        output, _ = self.recurrent(x)
        return self.head(output[:, -1, :]).squeeze(-1)


class MLPNetwork(nn.Module):
    """Multilayer perceptron for historical windows."""

    def __init__(self, config: DeepLearningConfig):
        super().__init__()

        layers = [
            nn.Flatten(),
            nn.Linear(
                config.lookback,
                config.hidden_size,
            ),
            nn.LayerNorm(config.hidden_size),
            nn.GELU(),
            nn.Dropout(config.dropout),
        ]

        for _ in range(config.num_layers - 1):
            layers.extend(
                [
                    nn.Linear(
                        config.hidden_size,
                        config.hidden_size,
                    ),
                    nn.LayerNorm(config.hidden_size),
                    nn.GELU(),
                    nn.Dropout(config.dropout),
                ]
            )

        layers.append(nn.Linear(config.hidden_size, 1))

        self.network = nn.Sequential(*layers)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.network(x).squeeze(-1)


def create_network(config: DeepLearningConfig) -> nn.Module:
    """Instantiate a configured neural network."""

    networks = {
        "lstm": LSTMNetwork,
        "gru": GRUNetwork,
        "mlp": MLPNetwork,
    }

    return networks[config.model](config)
