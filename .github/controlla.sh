#!/usr/bin/env bash
# Scarica dal sito tutti i file che servono senza rete e li confronta con l'archivio.
# Uso: controlla.sh <cartella dell'archivio> <indirizzo del sito>
set -u
cd "$1" || exit 1
base="${2%/}"
elenco=$(grep -o 'F=\[[^]]*\]' sw.js | grep -o '"[^"]*"' | tr -d '"' | grep -v '^\./$')
[ "$(printf '%s\n' "$elenco" | grep -c .)" -ge 5 ] || { echo "ERRORE: non trovo l'elenco dei file in sw.js"; exit 1; }
errori=0
tmp=$(mktemp)
for f in $elenco sw.js; do
  if ! curl -fsS --retry 3 --max-time 30 -o "$tmp" "$base/$f"; then
    echo "ERRORE: $f non si scarica"; errori=1
  elif ! cmp -s "$tmp" "$f"; then
    echo "ERRORE: $f sul sito è diverso dall'archivio"; errori=1
  else
    echo "ok $f"
  fi
done
curl -fsS --max-time 30 "$base/" | cmp -s - index.html || { echo "ERRORE: la pagina iniziale non si apre o è diversa"; errori=1; }
# GitHub spegne le azioni programmate dopo 60 giorni senza attività: avvisa al 45esimo.
giorni=$(( ($(date +%s) - $(git log -1 --format=%ct)) / 86400 ))
echo "Ultima modifica all'archivio: $giorni giorni fa"
if [ "$giorni" -ge "${SOGLIA_GIORNI:-45}" ]; then
  echo "ERRORE: fra $((60 - giorni)) giorni GitHub spegne questo controllo. Il sito può essere a posto: chiedi a Claude di fare una piccola modifica all'archivio."
  errori=1
fi
exit $errori
