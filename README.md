# Pre reqs

## Instale openspec
Instale openspec
```sh
npm install -g @fission-ai/openspec@latest
```

Inicie o openspec selecionando o opencode
```sh
openspec init
```

## Configure plugins do OpenCode

Instala o plugin openspec-opencode dentro de `.config/opencode/opencode.json`

```json
{
  "$schema": "https://opencode.ai/config.json",
    "plugin": [
        "opencode-plugin-openspec"
    ]
}
```
