#!/bin/bash
# Publica firestore.rules no projeto real. Roda no Cloud Shell, com a conta dona do projeto:
#   cd ~/s && git pull -q && bash docs/publicar-regras.sh
set -e
P=clipping-bbasset
T=$(gcloud auth print-access-token)
API=https://firebaserules.googleapis.com/v1/projects/$P
CORPO=$(python3 -c "import json;print(json.dumps({'source':{'files':[{'name':'firestore.rules','content':open('firestore.rules').read()}]}}))")
NOME=$(curl -sf -X POST -H "Authorization: Bearer $T" -H 'Content-Type: application/json' -H "x-goog-user-project: $P" -d "$CORPO" $API/rulesets | python3 -c "import json,sys;print(json.load(sys.stdin)['name'])")
curl -sf -X PATCH -H "Authorization: Bearer $T" -H 'Content-Type: application/json' -H "x-goog-user-project: $P" \
  -d "{\"release\":{\"name\":\"projects/$P/releases/cloud.firestore\",\"rulesetName\":\"$NOME\"}}" $API/releases/cloud.firestore >/dev/null
echo "REGRAS PUBLICADAS: $NOME"
