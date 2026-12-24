# Security Policy

## Supported Version

ChronosLab 0.1.0 is the initial functional release.

## Intended Deployment

ChronosLab is intended for local, single-user analytical experimentation.

The backend should remain bound to 127.0.0.1 unless appropriate
authentication, authorization, transport security, and deployment
controls have been independently implemented.

Do not expose the development server directly to the public internet.

## Data Protection

Uploaded datasets, local databases, generated reports, trained models,
and runtime artifacts should not be committed to public repositories.

Only load trusted serialized model artifacts. Artifact fingerprints
verify integrity but do not establish that serialized content is safe.

## Reporting a Vulnerability

Please report security concerns privately to the repository maintainer
through an available private communication channel.

Include:

- The affected application version
- A description of the issue
- Reproduction steps
- Potential impact
- Suggested remediation, if available

Do not include credentials, private datasets, or other sensitive
information in public issue reports.

## Dependency Security

Python and JavaScript dependency audits were performed during development.

A successful dependency audit does not guarantee that the application
or its dependencies are free of undiscovered security vulnerabilities.
