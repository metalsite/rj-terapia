# RJ Terapia — vitrine + área administrativa

Site do **RJ Terapia** com duas áreas que se comunicam pelo mesmo banco de dados:

- **`index.html` — vitrine pública.** Profissionais/serviços de terapia e massagem
  no Rio de Janeiro, com busca por nome, serviço, bairro e cidade, filtro por tipo
  de serviço, ordenação, cartões com foto, preço “a partir de”, tags e botão de
  WhatsApp. Mantém o banner **“Os 10 primeiros anunciantes são grátis”** e o botão
  **“Anuncie aqui”**, que aponta para a página `anuncio.html` já existente.
- **`admin.html` — área administrativa.** Acesso com **login do Google** restrito à
  conta administradora **`rjterapia@gmail.com`** (grafia confirmada). Lá você
  cadastra, edita, exclui, publica/oculta, destaca e marca anúncios como
  verificados. Tudo que você salva aparece (ou sai) da vitrine na hora.

Inclui **logo original** em vetor editável (`assets/logo.svg`, monograma RJ com
folha de bem-estar e fluxo, identidade escura + verde) e favicon derivado
(`assets/favicon.svg`), usados no cabeçalho, no login do admin e no rodapé.

> **Estado atual:** Firebase **conectado** e site pronto localmente para
> aprovação de publicação. Projeto **RJ Terapia** (`rj-terapia`, conta
> rjterapia@gmail.com, plano Spark gratuito, Analytics desativado), app web
> **RJ Terapia Web** registrado e configuração já preenchida em
> `assets/js/firebase-config.js`. O site ainda **não foi publicado** no GitHub.
> O **Firebase Storage não foi ativado** (o console exige o plano Blaze;
> nenhum faturamento/cartão foi vinculado), então o envio de foto por arquivo
> está desativado no admin — use URL da foto ou a ilustração local.

---

## Os 10 produtos/serviços iniciais

Itens de catálogo editáveis — **não são perfis fictícios de pessoas**, não têm
preço inventado (entram como “sob consulta”) nem WhatsApp. Ficam estruturados em
`assets/js/produtos-iniciais.js`, cada um com categoria, duração sugerida,
descrição curta e completa, tags e ilustração local original em `assets/img/`
(SVG, sem imagem externa):

| # | Produto/serviço | Categoria | Duração sugerida |
| --- | --- | --- | --- |
| 1 | Massagem Relaxante | Relaxamento | 60 min |
| 2 | Drenagem Linfática | Drenagem | 60 min |
| 3 | Massagem Terapêutica | Terapêutica | 60 min |
| 4 | Shiatsu | Terapia oriental | 50 min |
| 5 | Reflexologia Podal | Reflexologia | 40 min |
| 6 | Massagem com Pedras Quentes | Relaxamento | 70 min |
| 7 | Ventosaterapia | Terapia complementar | 40 min |
| 8 | Massagem Desportiva | Esportiva | 50 min |
| 9 | Liberação Miofascial | Terapêutica | 50 min |
| 10 | Quick Massage | Massagem rápida | 15 a 20 min |

### Como funciona a importação

1. Entre no `admin.html` com **rjterapia@gmail.com** (após publicar o site
   ou rodando localmente em `localhost`, domínio já autorizado).
2. Clique em **“⬇️ Importar os 10 produtos iniciais”**.
3. Cada item é gravado no Firestore com um **ID estável** (slug, ex.:
   `servico-massagem-relaxante`). Itens que já existirem são **pulados** —
   importar de novo nunca duplica nem sobrescreve suas edições.
4. Depois de importados, são anúncios normais: editar, excluir,
   publicar/ocultar, trocar foto/texto, preencher preço e WhatsApp.

Com o Firebase configurado, a vitrine lê **somente** os anúncios publicados do
Firestore. O seed **não ressuscita** itens excluídos: ele só volta se você
clicar em importar de novo, de propósito.

---

## Como funciona (resumo técnico)

| Parte | Tecnologia |
| --- | --- |
| Páginas | HTML/CSS/JS próprios, sem framework pesado — prontas para GitHub Pages |
| Login | Firebase Authentication (provedor Google), só `rjterapia@gmail.com` |
| Anúncios | Cloud Firestore, coleção `anuncios` |
| Fotos | URL externa ou ilustração local; upload por arquivo aguarda o Firebase Storage (Blaze) |
| Segurança | `firestore.rules` publicado (allowlist do e-mail admin); `storage.rules` pronto para quando o Storage existir |
| Logo/ilustrações | SVG locais originais em `assets/` |

A vitrine só consegue ler anúncios com `publicado == true`. Criar, editar e
excluir exige login com e-mail verificado na allowlist — garantido pelas regras
no servidor do Firebase, não só pela tela.

### Campos de cada anúncio

Nome do profissional/anunciante, tipo de serviço/categoria, bairro, cidade,
descrição curta, descrição completa, preço a partir de (opcional), duração
sugerida, horário/atendimento (opcional), WhatsApp — número brasileiro ou link
`wa.me`, validado de forma tolerante — tags/características, foto por URL
(ou arquivo local `assets/...`; upload por arquivo quando o Storage for
ativado), ordem de exibição opcional e as
opções **publicado**, **destaque** e **verificado**.

---

## Firebase já configurado (projeto rj-terapia)

Configuração feita em 2026-12-16 na conta **rjterapia@gmail.com** e conferida
no console:

- **Projeto:** RJ Terapia, ID `rj-terapia`, plano **Spark** (gratuito),
  Google Analytics desativado. App web **RJ Terapia Web** registrado, sem
  Firebase Hosting; a configuração já está em
  `assets/js/firebase-config.js` (a `apiKey` web identifica o projeto, não é
  senha — quem protege os dados são as regras do Firestore).
- **Authentication:** provedor **Google** ativo, e-mail de suporte
  rjterapia@gmail.com. Domínios autorizados incluem `localhost`,
  `thyagorbr-debug.github.io`, `rj-terapia.firebaseapp.com` e
  `rj-terapia.web.app`.
- **Firestore:** banco `(default)` Standard, modo de produção, região
  **`southamerica-east1`** (São Paulo). As regras de `firestore.rules` já
  foram **publicadas e conferidas**: visitante lê só anúncios publicados;
  criar/editar/excluir exige login com e-mail verificado
  **rjterapia@gmail.com**. A coleção `anuncios` nasce na primeira importação.
- **Storage: pendente.** O console exige upgrade para o plano **Blaze**
  (faturamento) para criar o bucket; **nenhum faturamento ou cartão foi
  vinculado** e nenhum bucket foi criado, embora `storageBucket` apareça na
  configuração. Por isso `uploadStorageAtivo` está `false` em
  `assets/js/site-config.js` e o campo de arquivo do admin fica desativado
  com aviso. Para reativar no futuro: ative o Storage no console, publique
  `storage.rules` e troque a flag para `true`.

### Manutenção das regras e do admin

- O e-mail administrador **rjterapia@gmail.com** precisa bater em
  `assets/js/site-config.js`, `firestore.rules` e `storage.rules`.
- Se editar `firestore.rules`, publique de novo em **Firestore Database →
  Rules → Publish** no console; o arquivo no repositório é a cópia versionada.
- Nome, slogan e texto do botão ficam em `assets/js/site-config.js`.

### Testar localmente

```bash
cd ~/workspace/catalogo-produtos-admin
python3 -m http.server 8000
```

Abra <http://localhost:8000> e <http://localhost:8000/admin.html>.
A vitrine lê os anúncios publicados do Firestore (vazia até a importação);
no admin, entre com rjterapia@gmail.com e clique em **Importar os 10
produtos iniciais**. (O link “Anuncie aqui” só funciona depois de publicado,
pois `anuncio.html` vive no repositório — veja abaixo.)

---

## Publicação futura no repositório existente

Destino confirmado: **`thyagorbr-debug/rj-terapia`** (branch `main`), que hoje
tem `README.md`, `index.html` e `anuncio.html`.

> ⚠️ **Publicação aguardando aprovação do Thyago.** O Firebase já está
> conectado; falta aprovar a troca da página pública no repositório. Logo
> após publicar, entre no admin e importe os 10 produtos para a vitrine não
> ficar vazia.

Quando for publicar, os arquivos desta pasta entram assim:

| Arquivo local | No repositório `thyagorbr-debug/rj-terapia` |
| --- | --- |
| `index.html` | **Substitui** o `index.html` atual (nova vitrine) |
| `admin.html` | Novo — área administrativa |
| `assets/logo.svg`, `assets/favicon.svg` | Novos — logo e favicon |
| `assets/css/styles.css` | Novo — visual escuro + verde |
| `assets/js/*.js` | Novos — vitrine, admin, config, seed dos 10 |
| `assets/img/*.svg` | Novos — ilustrações dos 10 serviços |
| `firestore.rules`, `storage.rules` | Novos — versionados no repo (publicar também no console do Firebase) |
| `firebase-config.example.js` | Novo — referência do formato da config |
| `README.md` | **Substitui/atualiza** o `README.md` atual |
| *(nada)* | **`anuncio.html` é preservado intacto** — não é apagado, recriado nem sobrescrito; os botões “Anuncie aqui” apontam para ele |

Os três perfis demonstrativos da página atual **não** foram migrados: os
anúncios reais entram pelo admin (importação dos 10 serviços + cadastros).

---

## Estrutura de arquivos

```
catalogo-produtos-admin/
├── index.html                      Vitrine pública RJ Terapia
├── admin.html                      Área administrativa (login Google)
├── firebase-config.example.js      Exemplo do formato da configuração
├── firestore.rules                 Regras dos anúncios (já publicadas no Firebase)
├── storage.rules                   Regras das fotos (publicar quando o Storage existir)
├── README.md                       Este arquivo
└── assets/
    ├── logo.svg                    Logo original RJ Terapia (editável)
    ├── favicon.svg                 Favicon derivado da logo
    ├── css/
    │   └── styles.css              Visual escuro + verde
    ├── img/                        Ilustrações SVG dos 10 serviços
    └── js/
        ├── site-config.js          Nome, slogan, botão, e-mail admin
        ├── firebase-config.js      Configuração do projeto rj-terapia (preenchida)
        ├── firebase-app.js         Inicialização + aviso de configuração
        ├── produtos-iniciais.js    Seed dos 10 produtos/serviços
        ├── utils.js                Preço R$, WhatsApp, busca, URLs seguras
        ├── public.js               Lógica da vitrine (+ prévia do seed)
        └── admin.js                Login + cadastro + importação dos 10
```

## Próximos passos (dependem do Thyago)

1. **Aprovar a publicação** no repositório `thyagorbr-debug/rj-terapia`,
   substituindo o `index.html`/`README.md` atuais, adicionando
   `admin.html`, `assets/` e as regras, e preservando o `anuncio.html`.
2. **Entrar no admin** publicado com rjterapia@gmail.com e **importar os 10
   produtos iniciais**.
3. **Preencher** preço, WhatsApp e foto (por URL) de cada produto.
4. Decidir depois se ativa o **Blaze/Storage** para upload de foto por
   arquivo; sem isso, o site funciona normalmente com URL/ilustração local.

## Dicas de uso

- **Rascunho:** desmarque “Publicado” para preparar um anúncio sem mostrar
  na vitrine. Depois, **👁️ Publicar** na lista.
- **Verificado:** marque só após conferir o profissional — vira selo de
  confiança na vitrine.
- **Ordem:** destaques primeiro; depois o campo “Ordem de exibição”
  (menor primeiro) e os mais recentes.
- **Foto:** por enquanto, use URL de imagem já publicada (depende do site de
  origem continuar no ar) ou mantenha a ilustração local. O envio por
  arquivo (até 5 MB) volta quando o Firebase Storage for ativado.
