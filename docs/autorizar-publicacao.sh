#!/bin/bash
# Autoriza este repositório (só a branch main) a publicar em comunicabbasset.web.app.
# Roda uma única vez, no Cloud Shell, com a conta dona do projeto. Não cria nenhuma chave.
set -e
P=clipping-bbasset
NUM=500747788471
REPO_ID=1499629213   # bbassetm-hub/sistemacomunicacao
SA=publicador-site@$P.iam.gserviceaccount.com
gcloud config set project $P
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com firebasehosting.googleapis.com
gcloud iam service-accounts describe $SA >/dev/null 2>&1 ||
  gcloud iam service-accounts create publicador-site --display-name="Publica o site pelo GitHub"
gcloud iam workload-identity-pools describe github --location=global >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools create github --location=global --display-name="GitHub"
gcloud iam workload-identity-pools providers describe github --location=global --workload-identity-pool=github >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools providers create-oidc github --location=global --workload-identity-pool=github \
    --issuer-uri=https://token.actions.githubusercontent.com \
    --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
    --attribute-condition="assertion.repository_id=='$REPO_ID' && assertion.ref=='refs/heads/main'"
sleep 10
gcloud iam service-accounts add-iam-policy-binding $SA --role=roles/iam.workloadIdentityUser --format="value(etag)" \
  --member="principalSet://iam.googleapis.com/projects/$NUM/locations/global/workloadIdentityPools/github/attribute.repository_id/$REPO_ID"
gcloud projects add-iam-policy-binding $P --member=serviceAccount:$SA --role=roles/firebasehosting.admin --condition=None --format="value(etag)"
echo TUDO CERTO
