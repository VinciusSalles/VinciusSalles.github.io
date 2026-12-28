# Graduômetro: como o sistema está organizado

O sistema é dividido em blocos. Cada bloco cuida de uma parte só, e as partes conversam por caminhos declarados: os `import` no site e as funções no servidor.

## Site (o que o aluno e o professor abrem no celular)

| Arquivo | O que faz |
|---|---|
| `index.html` | Só a estrutura das telas. Não tem código nem estilo dentro. |
| `css/estilo.css` | Cores, tamanhos e o visual de todas as telas |
| `js/config.js` | **Bloco da escola.** É o único arquivo que muda de uma academia para outra: tem o link do servidor dela. |
| `js/base.js` | Peças comuns: conversa com o servidor, memória do celular, GPS, mensagens e troca de telas |
| `js/ficha.js` | Desenho da faixa, barra do graduômetro, ranking, foto 3x4 e ficha do atleta |
| `js/aluno.js` | Tela que abre ao ler o QR Code: confirma a presença com GPS |
| `js/inicio.js` | Tela inicial: "Minha ficha" pelo código e lista de professores |
| `js/professor.js` | Tela do professor: QR Code, presentes, progresso, fichas, graduação, cartaz e professores |
| `js/dashboard.js` | Início do professor (números do dia, avisos) e as cinco abas |
| `js/relatorio.js` | Relatório mensal de presença |
| `js/painel.js` | Painel do professor: ativos, faixa, idade, frequência, alunos novos e quem está treinando menos |
| `js/evolucao.js` | Na ficha do aluno: sequência, meta do mês, medalhas, currículo e próximos campeonatos |
| `js/card.js` | Card para Instagram, desenhado no próprio celular do aluno |
| `js/academia.js` | Ferramentas do professor: sentindo falta, aniversários, evento de graduação, mural, campeonatos e cards de menores |
| `js/mensalidades.js` | Mensalidades: confirmar pagamento e mudar vencimento (professor e secretaria) |
| `js/app.js` | Ponto de entrada: escolhe a tela certa pelo endereço |

## Servidor (Google Apps Script)

Os blocos ficam em `servidor/` e rodam na ordem do número:

| Bloco | O que faz |
|---|---|
| `01-config.gs` | Constantes, valores padrão da aba Config, instalação (`configurar`) e tabela do graduômetro |
| `02-api.gs` | Recebe os pedidos do site e chama a ação certa |
| `03-fotos.gs` | Fotos 3x4 |
| `04-presenca.gs` | Presença pelo QR Code e "minha ficha" |
| `05-relatorio.gs` | Relatório mensal |
| `06-professor.gs` | Senha, QR Code, lista da aula, local e presença manual |
| `07-pedidos.gs` | Pedido de presença sem QR Code (função antiga, fora do site) |
| `08-professor-alunos.gs` | Liberar celular, professores, QR fixo, ficha e graduação |
| `09-dados.gs` | Leitura da planilha e memória rápida |
| `10-graduometro.gs` | Progresso, ranking e ficha do colega |
| `11-ficha.gs` | Idade e peso pelas tabelas da IBJJF |
| `12-cache.gs` | Memória rápida |
| `13-util.gs` | Utilitários (segredo, horário, distância, datas) |
| `14-mensalidades.gs` | Mensalidades, vencimento por aluno e lembrete |
| `15-academia.gs` | Mural, campeonatos, currículo, sequência, medalhas, meta e card |
| `16-painel.gs` | Dados do painel do professor |

No Apps Script, todos os arquivos de um projeto funcionam como um só. Por isso dá para colar os blocos como arquivos separados, ou colar tudo junto num arquivo só, como já se faz hoje.

## Depois de mudar qualquer bloco

Rode:

```
python3 presenca/ferramentas/montar.py
```

Ele faz duas coisas:

- junta os blocos do servidor na página `codigo.html`, que tem o botão "Copiar código" para colar no Apps Script;
- atualiza a versão (`?v=`) dos arquivos do site, para o celular não misturar arquivos velhos e novos.

## Acesso do desenvolvedor

Entra pela mesma tela do professor, com senha própria. Vê tudo o que o professor vê e também o botão de WhatsApp em "Sentindo falta". O servidor só envia os números nesse acesso.

A senha não fica na planilha. No Apps Script, vá em Configurações do projeto → Propriedades do script e crie `SENHA_DEV`, com uma senha diferente das outras. Sem essa propriedade, o acesso fica desligado.

## Instalar em outra escola

1. **Planilha e servidor:** crie uma Planilha Google para a escola. Em Extensões → Apps Script, cole o código de `codigo.html` e execute `configurar`. Depois vá em Implantar → Nova implantação → App da Web (Executar como: Eu; Quem pode acessar: Qualquer pessoa) e copie o link, que termina em `/exec`.
2. **Site:** copie a pasta `presenca/` com outro nome, por exemplo `escola-x/`. Troque o `logo.jpg` e o `icone.jpg` pelos da escola e cole o link do passo 1 em `js/config.js`.
3. **Regras da escola:** na planilha nova, ajuste a aba Config (senha do professor, local, horário) e a aba Graduacoes (tempos e treinos de cada faixa). Para outra arte marcial, basta trocar as faixas dessa aba.

Os dados de cada escola ficam na planilha dela e não se misturam com os das outras.
