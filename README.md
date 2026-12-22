# MAISON — Closet virtual

Protótipo responsivo em HTML, CSS e JavaScript puro, sem framework, CDN, npm ou backend.

## Como executar

1. Extraia a pasta inteira do ZIP.
2. Abra `index.html` em Chrome, Edge ou Firefox atualizado.
3. Para garantir uma origem estável para o IndexedDB, recomenda-se servir a pasta via HTTP local. Se você tem Python instalado, execute na pasta do projeto:

   ```bash
   python -m http.server 8000
   ```

   Depois acesse `http://localhost:8000`. Também é possível usar uma extensão de servidor local da IDE.

## Estrutura

```text
maison-closet/
├── index.html
├── README.md
└── assets/
    ├── css/style.css
    ├── js/
    │   ├── storage.js    # Persistência IndexedDB
    │   ├── closet.js     # Catálogo, filtros, upload PNG/WebP
    │   ├── editor.js     # Editor, drag-and-drop, escala e camadas
    │   └── app.js        # Inicialização e integração
    ├── img/              # Ilustrações SVG locais
    └── libs/
        ├── css/          # Reservado para bibliotecas externas
        └── js/           # Reservado para bibliotecas externas
```

Os scripts clássicos são carregados com `defer` em ordem de dependência para permitir também a abertura direta do HTML. Não há JavaScript ou CSS inline no arquivo HTML.

## Funcionalidades

- Importação de várias imagens PNG e WebP, preservando o canal alfa original.
- Categorias, filtro por nome e closet com cabides, nichos e gavetas.
- Clique ou arraste uma peça para o editor; mova com mouse, toque ou setas do teclado.
- Selecione uma peça para redimensionar, mudar a ordem da camada ou excluir do look.
- Salve, reabra, edite e exclua looks com nome e ocasião.
- Persistência local em IndexedDB das peças importadas e dos looks explicitamente salvos.

## Limitações

- Não há login, backend, sincronização entre dispositivos ou remoção de fundo automática.
- As peças iniciais são ilustrações SVG demonstrativas.
- O rascunho não salvo não é persistido. O look demonstrativo é carregado ao abrir a página.
- A persistência depende das permissões, espaço e origem do navegador. Se não estiver disponível, a interface informa que os dados estão somente na sessão. Limpar os dados do navegador apaga o catálogo importado e os looks. O armazenamento não é backup.
- Nenhuma biblioteca externa é usada; as pastas `assets/libs/js` e `assets/libs/css` estão vazias.
