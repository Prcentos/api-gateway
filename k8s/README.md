# K8s部署

## 一键部署
```bash
chmod +x apply.sh
./apply.sh
```

## 手动部署
```bash
kubectl apply -f namespace.yaml
kubectl apply -f secret.yaml
kubectl apply -f configmap.yaml
kubectl apply -f deployment.yaml
kubectl apply -f hpa.yaml
kubectl apply -f network-policy.yaml
kubectl apply -f admin-deployment.yaml
kubectl apply -f ingress.yaml
```

## 验证
```bash
kubectl get pods -n gateway
kubectl get svc -n gateway
```

## 访问
```bash
kubectl port-forward -n gateway svc/gateway-service 3000:80
curl http://localhost:3000/gateway/health
```