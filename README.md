# Lista
Tarefas e projetos pessoais, em PWA: projetos e subprojetos, seções, subtarefas, prioridades, datas, prazos, repetições, etiquetas, filtros, comentários, anexos, lembretes e metas, sem limite de quantidade. Nenhum dado pessoal fica neste repositório.

## Onde ficam os dados
Na pasta **Lista** do Google Drive da usuária (escopo `drive.file`):
- `lista.json`: projetos, seções, tarefas abertas, etiquetas, filtros, comentários e preferências;
- `concluidas-AAAA-MM.json`: histórico de concluídas, um arquivo por mês;
- `Backups/`: uma cópia por dia, 30 dias; `Anexos/`: arquivos dos comentários; `Perfis/`: fotos de perfil que ela enviar pelo app; `Pessoas/`: fotos das pessoas.

A pasta é achada por uma marca (`appProperties.lista`), então pode ser movida ou renomeada. Há uma cópia no aparelho (IndexedDB) para funcionar sem internet. Cada registro tem um carimbo `u`; ao sincronizar, vale o mais novo de cada registro. Arquivo com formato desconhecido nunca é sobrescrito.

## Visões
Ao abrir, a pessoa escolhe Pessoal, Profissional, Casa ou tudo. O campo `vis` do projeto define a visão (subprojeto herda; sem escolha, vale um palpite pelo nome). Na Entrada, cada tarefa guarda a sua em `v`. A busca e o Progresso olham tudo.

## Pessoas
Ficam em `prefs` com id `pessoa:…` (nome, foto no Drive e enquadramento); a tarefa guarda `pess`, lista de ids. Na digitação rápida, `+Nome`; nos filtros, `+Nome`, `com pessoa` e `sem pessoa`.

## Servidor (Supabase)
- Login: Supabase Auth.
- Drive: Edge Function `pauta-drive` (mesma conexão Google do Postal). Se o Google pedir nova autorização, reconecte no Postal → Configurações.
- Lembretes: tabela `lista_reminders` (só título e hora, com RLS), função `lista-push` (Web Push) e o agendamento `lista-lembretes` (pg_cron, a cada minuto).
- Tarefas ditadas ao Claude: tabela `lista_entrada` (RLS; o app só lê e apaga). Ao sincronizar, cada linha vira uma tarefa na Entrada, na visão indicada e com a data (`due`), se houver, e só é apagada depois de salva no Drive.
- Importação: função `lista-todoist` só lê o Todoist, com o token guardado pelo Mirante.

## Arquivos
`nucleo.js` (datas, repetições, digitação rápida, filtros, mescla), `dados.js` (Drive, aparelho, lembretes), `cena.js` (céu e água animados), `app.js` (telas), `index.html`, `sw.js`.
A cada mudança, aumente a versão em `sw.js` (CACHE e V), em `lista-version` e nos `?v=` do `index.html`.

## Publicação
Settings > Pages > Deploy from a branch > main / (root). Para o login com Google, autorize https://ventinjadi.github.io/Lista/ e https://ventinjadi.github.io/Lista/index.html em Supabase Auth → Redirect URLs.
