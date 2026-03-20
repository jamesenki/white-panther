# Technology Stack

**Analysis Date:** 2026-02-02

## Languages

**Primary:**
- TypeScript - Web portal and Lambda integration services
- Python - Ingestion service and document intelligence processing

**Secondary:**
- JavaScript - Frontend and Node.js Lambda functions

## Runtime

**Environment:**
- Node.js (LTS) - TypeScript/JavaScript Lambda functions and React web portal
- Python 3.11+ - Document processing and ingestion service

**Package Managers:**
- npm - JavaScript/TypeScript dependencies
- pip - Python dependencies with requirements.txt or pyproject.toml

## Frameworks

**Web Frontend:**
- React - Web portal UI (TypeScript)
- WebSocket API integration - Chat and real-time notifications

**Backend/Serverless:**
- AWS Lambda - All serverless compute across ingestion, processing, integration services
- AWS Step Functions - Workflow orchestration and state management
- AWS API Gateway - RESTful endpoints and WebSocket APIs

**Testing:**
- Not yet specified in architecture document

**Build/Dev:**
- AWS SAM or Serverless Framework - Lambda function deployment
- CloudFormation - Infrastructure as Code

## Key Dependencies

**Critical:**
- AWS SDK (JavaScript/Python) - AWS service integrations
- OpenAI/Bedrock SDK - GPT-4 integration for document intelligence
- openpyxl (Python) - Excel file parsing
- AWS Textract client - OCR document parsing

**Infrastructure:**
- aws-lambda-python-runtime - Python 3.11 runtime layer
- aws-lambda-nodejs-runtime - Node.js runtime support
- boto3 - Python AWS SDK
- aws-sdk-js-v3 - JavaScript AWS SDK

**Data Access:**
- AWS SDK DynamoDB client - Order and state persistence
- AWS SDK S3 client - Document and data lake storage
- Apache Iceberg SDK - Analytics data lake format

## Configuration

**Environment:**
- Configuration via AWS Lambda environment variables
- Secrets management through AWS Secrets Manager
- Database connection strings stored in Secrets Manager (never hardcoded)

**Build:**
- SAM template (template.yaml) or Serverless Framework serverless.yml
- CloudFormation templates for infrastructure
- Environment-specific configurations (dev/staging/prod)

**Development:**
- SAM CLI for local Lambda testing
- AWS CLI configured for AWS account access
- Docker for local DynamoDB and Lambda runtime simulation

## Platform Requirements

**Development:**
- AWS account with appropriate IAM permissions
- AWS CLI v2+
- Node.js 18+ LTS
- Python 3.11+
- Docker (for local DynamoDB/Lambda simulation)
- AWS SAM CLI or Serverless Framework

**Production:**
- AWS deployed across multi-AZ regions
- No on-premises infrastructure
- CloudFront CDN for web portal distribution
- WAF enabled on API Gateway

## Authentication

**Portal:**
- Amazon Cognito for user authentication
- OAuth 2.0 integration for third-party systems

**API:**
- OAuth 2.0 token-based authentication
- API Gateway authorizers

## Monitoring & Deployment

**Monitoring:**
- Amazon CloudWatch - Logs and metrics
- AWS X-Ray - Distributed tracing
- PagerDuty - Incident alerting integration

**CI/CD:**
- Not yet specified (AWS CodePipeline or GitHub Actions recommended)

---

*Stack analysis: 2026-02-02*
*Status: Designed architecture - implementation phase 1 pending*
