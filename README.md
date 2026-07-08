# Painel de cobrança — frontend

Site do painel visual, já configurado para falar com o backend publicado em
`https://autocob.up.railway.app`. Dá para trocar esse endereço a qualquer
momento clicando em "⚙ Servidor" dentro do próprio painel.

## Testar localmente

```bash
npm install
npm run dev
```

Abre o endereço que aparecer no terminal (geralmente `http://localhost:5173`).

## Publicar no Vercel (gratuito)

1. Suba esta pasta para um repositório novo no GitHub:
   ```bash
   git init
   git add .
   git commit -m "painel de cobranca frontend"
   ```
   Crie o repositório em github.com e siga as instruções de `git remote add origin ...` / `git push`.

2. Entre em [vercel.com](https://vercel.com) e faça login com GitHub.
3. **Add New** → **Project** → selecione este repositório.
4. O Vercel detecta automaticamente que é um projeto Vite — não precisa mudar nada, é só clicar em **Deploy**.
5. Em alguns segundos você recebe uma URL pública, tipo `https://painel-cobranca.vercel.app` — funciona no computador e no celular normalmente, como qualquer site (dá até para "adicionar à tela inicial" no celular, ficando com cara de app).

Pronto: painel público + backend público + WhatsApp automático, tudo conectado.
