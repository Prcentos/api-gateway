#!/bin/bash

set -e

NAMESPACE="gateway"

echo "======================================"
echo "Gateway K8s Deployment Script"
echo "======================================"

echo "[1/6] Creating namespace..."
kubectl apply -f namespace.yaml
kubectl create namespace "$NAMESPACE" --dry-run=client -o yaml | kubectl apply -f -

echo "[2/6] Creating secrets..."
kubectl apply -f secret.yaml

echo "[3/6] Creating configmap..."
kubectl apply -f configmap.yaml

echo "[4/6] Deploying gateway service..."
kubectl apply -f deployment.yaml
kubectl apply -f hpa.yaml
kubectl apply -f network-policy.yaml

echo "[5/6] Deploying admin console..."
kubectl apply -f admin-deployment.yaml

echo "[6/6] Deploying ingress..."
kubectl apply -f ingress.yaml || echo "Warning: Ingress may require ingress controller"

echo ""
echo "======================================"
echo "Deployment completed!"
echo "======================================"
echo ""
echo "Check deployment status:"
echo "  kubectl get pods -n $NAMESPACE"
echo "  kubectl get svc -n $NAMESPACE"
echo ""
echo "Access gateway:"
echo "  kubectl port-forward -n $NAMESPACE svc/gateway-service 3000:80"
echo ""
echo "Check logs:"
echo "  kubectl logs -n $NAMESPACE -l app=gateway -f"
echo "======================================"