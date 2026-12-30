# Radar Diário
Portal independente de curadoria de notícias, direito, educação e gestão pública, em português brasileiro. Duas editorias: Brasil e Mundo (6h) e Jurídico e Educacional (8h), horário de Brasília.

## Portal
Site estático sem dependências, sem credenciais e sem anúncios ativos. Hospedagem inicial pode ser GitHub Pages; para futura monetização, avaliar hospedagem apropriada. O leitor de voz usa Web Speech API, sem criar MP3.

## Publicação de edições
Cada editoria tem seu próprio índice `data/<canal>/index.json`, onde canal é `mundo` ou `educacao`. Uma edição diária usa id YYYY-MM-DD; extraordinária pode usar YYYY-MM-DD-extra-<slug>. Nunca sobrescrever silenciosamente uma edição existente. Arquivar cada edição em `data/<canal>/<id>.json`. Atualizar somente o índice da editoria respectiva, preservando todas as entradas anteriores. Usar commit atômico dos dois arquivos e validar que o índice referencia a edição. Se houver concorrência, reler o HEAD e reaplicar sem apagar outros conteúdos. Não publicar dados privados, citações internas, texto copiado integral, nem afirmações sem fontes verificáveis.

### Edição
```json
{
  "schema": 1,
  "channel": "mundo",
  "id": "2027-01-01",
  "date": "2027-01-01",
  "publishedAt": "2027-01-01T09:05:00Z",
  "title": "Radar Brasil e Mundo — 1º de janeiro",
  "summary": "Síntese editorial.",
  "intro": "Texto falado de abertura.",
  "narration": "Roteiro integral em estilo jornal falado, sem URLs, códigos de citação ou tabelas.",
  "articles": [
    {
      "category": "Brasil",
      "title": "Título verificado",
      "body": "Resumo original dos fatos, com contexto e qualificações.",
      "impact": "Análise opcional, distinguida dos fatos.",
      "narration": "Versão falada desta matéria, incluindo eventual impacto.",
      "sources": [{"label":"Nome da fonte", "url":"https://example.org/documento", "date":"2027-01-01"}]
    }
  ],
  "outro": "Encerramento opcional.",
  "corrections": ""
}
```
O exemplo acima é apenas estrutural, não representa notícia real. Para fontes, utilizar URLs diretas verificadas e datas quando disponíveis.

### Índice
```json
{"schema":1,"channel":"mundo","editions":[{"id":"2027-01-01","date":"2027-01-01","publishedAt":"2027-01-01T09:05:00Z","title":"Radar Brasil e Mundo — 1º de janeiro","summary":"Síntese editorial","headlines":["Título verificado"],"keywords":["assunto"]}]}
```
O arquivo pesquisa títulos, resumos e palavras-chave. Cada edição mantém URL própria por parâmetros de consulta.

## Desenvolvimento local
No diretório raiz: `python3 -m http.server 8000` e abrir http://localhost:8000 . O navegador precisa suportar síntese de voz para ouvir. Testar no Chrome/Edge e nos navegadores móveis. Não há scripts de publicidade nem analytics nesta versão.
