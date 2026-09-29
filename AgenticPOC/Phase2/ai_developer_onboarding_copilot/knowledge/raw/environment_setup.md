---
source_file: environment_setup.md
document_type: environment_setup
department: Engineering / DevOps / SME
role: developer
access_level: internal
last_updated: 2026-03-08
---

# Local Environment Setup (Fictional Demo Content)

> This is fictional demo content for a capstone project. Commands and values are placeholders.

## Prerequisites

- A configured corporate laptop with VPN access.
- Git repository access requested through the access-request SOP.
- Demo runtime: Python 3.11+ and Node.js 20+ (demo values).

## Steps

1. Connect to the VPN.
2. Clone the demo service repository using your granted Git access.
3. Copy `.env.example` to `.env` and fill in demo local values. Do not use production secrets.
4. Install dependencies with the project package manager.
5. Run the local test suite to confirm the setup.

## Running the service locally

Start the demo service with the documented run command in the repository README. The service
listens on a local port defined in your `.env` file.

## Troubleshooting

- Cannot clone: confirm Git access was granted and VPN is connected.
- Dependency errors: confirm the required runtime versions are installed.
- Service will not start: check that required `.env` values are set.
