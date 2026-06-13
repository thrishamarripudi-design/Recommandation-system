"""
deployment/sagemaker_deploy.py

SageMaker inference script for the hybrid recommendation engine.
Implements the four required SageMaker handler functions.

Usage:
  1. Package artifacts:
       tar -czf model.tar.gz models/ processed/item_metadata.csv processed/popularity_baseline.csv processed/cleaned_interactions.csv
       aws s3 cp model.tar.gz s3://YOUR_BUCKET/rec-engine/model.tar.gz

  2. Deploy (run once from a notebook or CI):
       python deployment/sagemaker_deploy.py --deploy

  3. Invoke from FastAPI:
       See invoke_example() below.
"""

import os
import json
import logging
import argparse
import numpy as np

logger = logging.getLogger(__name__)


# ── SageMaker handler functions ───────────────────────────────────────────────

def model_fn(model_dir: str):
    """
    Called once when the endpoint container starts.
    Loads all recommendation artifacts into memory.
    """
    from app.services.recommender_service import load_all_models
    load_all_models(
        models_dir=os.path.join(model_dir, "models"),
        processed_dir=os.path.join(model_dir, "processed"),
    )
    logger.info("Recommendation models loaded in SageMaker container.")
    return {}   # state is in module-level _state dict


def input_fn(request_body: str, content_type: str = "application/json") -> dict:
    """
    Parse the incoming request payload.
    Expected JSON:
      {"action": "recommend_user",  "user_id": "...", "top_n": 10}
      {"action": "similar_items",   "product_id": "...", "top_n": 10}
      {"action": "popular",         "top_n": 10, "category": null}
    """
    if content_type != "application/json":
        raise ValueError(f"Unsupported content type: {content_type}")
    return json.loads(request_body)


def predict_fn(input_data: dict, model) -> dict:
    """
    Route to the appropriate inference function.
    """
    from app.services.recommender_service import (
        get_user_recommendations,
        get_similar_products,
        get_popular_products,
    )

    action = input_data.get("action", "popular")

    if action == "recommend_user":
        results = get_user_recommendations(
            user_id=input_data["user_id"],
            top_n=input_data.get("top_n", 10),
            alpha=input_data.get("alpha"),
        )
    elif action == "similar_items":
        results = get_similar_products(
            product_id=input_data["product_id"],
            top_n=input_data.get("top_n", 10),
        )
    elif action == "popular":
        results = get_popular_products(
            top_n=input_data.get("top_n", 10),
            category=input_data.get("category"),
        )
    else:
        raise ValueError(f"Unknown action: {action}")

    return {"action": action, "results": results}


def output_fn(prediction: dict, accept: str = "application/json") -> str:
    """Serialise prediction dict to JSON string."""
    return json.dumps(prediction, default=str)


# ── Deployment helper (run locally to create the endpoint) ───────────────────

def deploy_endpoint(
    model_s3_uri: str,
    role_arn: str,
    endpoint_name: str = "rec-engine-endpoint",
    instance_type: str = "ml.m5.large",
):
    """
    Deploy the model to a SageMaker real-time inference endpoint.
    Requires boto3 + sagemaker SDK installed and AWS credentials configured.
    """
    import sagemaker
    from sagemaker.sklearn import SKLearnModel

    model = SKLearnModel(
        model_data=model_s3_uri,
        role=role_arn,
        entry_point="sagemaker_deploy.py",
        source_dir=".",
        framework_version="1.2-1",
        py_version="py3",
    )
    predictor = model.deploy(
        initial_instance_count=1,
        instance_type=instance_type,
        endpoint_name=endpoint_name,
    )
    print(f"Endpoint deployed: {endpoint_name}")
    return predictor


def invoke_example(endpoint_name: str = "rec-engine-endpoint"):
    """
    Example: call the SageMaker endpoint from FastAPI or any Python client.
    """
    import boto3

    runtime = boto3.client("sagemaker-runtime", region_name="us-east-1")

    payload = json.dumps({"action": "recommend_user", "user_id": "A1B2C3", "top_n": 5})
    response = runtime.invoke_endpoint(
        EndpointName=endpoint_name,
        Body=payload,
        ContentType="application/json",
        Accept="application/json",
    )
    result = json.loads(response["Body"].read())
    print(f"Got {len(result['results'])} recommendations")
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--deploy",         action="store_true")
    parser.add_argument("--model-s3-uri",   default="s3://your-bucket/rec-engine/model.tar.gz")
    parser.add_argument("--role-arn",       default="arn:aws:iam::123456789:role/SageMakerRole")
    parser.add_argument("--endpoint-name",  default="rec-engine-endpoint")
    args = parser.parse_args()

    if args.deploy:
        deploy_endpoint(args.model_s3_uri, args.role_arn, args.endpoint_name)
    else:
        print("Run with --deploy to create the SageMaker endpoint.")
        print("Example invoke:")
        print('  import json, boto3')
        print('  runtime = boto3.client("sagemaker-runtime")')
        print('  response = runtime.invoke_endpoint(EndpointName="rec-engine-endpoint", Body=json.dumps({"action":"popular","top_n":5}), ContentType="application/json")')
