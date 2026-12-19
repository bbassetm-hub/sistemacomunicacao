// Histórico de versões do sistema. A primeira da lista é a versão atual.
// Toda mudança publicada ganha uma versão nova no topo. Regras em CLAUDE.md ("Versões").
//   tipo: 'grande' (muda o uso para todos) · 'melhoria' (novidade) · 'correcao' (ajuste ou conserto)
const VERSOES = [
  { versao: '2.0.0', data: '2026-12-18', tipo: 'grande', titulo: 'Programação de conteúdo', itens: [
    'O menu Podcasts virou Programação, com tudo o que a comunicação publica: podcasts Investir a Fundo e Mercado Delas, vídeos, Instagram e LinkedIn.',
    'Cada programação tem plataforma e tipo de conteúdo, como Reels, Carrossel, Stories, Shorts, Artigo ou Corte do episódio.',
    'Novos campos: responsável, campanha ou tema, link do conteúdo e horário da publicação.',
    'Novos status no fluxo de trabalho: Em produção e Agendado.',
    'O calendário pode ser visto por mês ou por semana. A visão semanal mostra cada compromisso em detalhe.',
    'Cada conteúdo aparece na data de gravação ou produção (com contorno) e na de publicação (preenchida).',
    'O calendário passou a ocupar a largura toda da tela. Os itens sem data ficam logo abaixo.',
    'Copiar programação copia o mês ou a semana que está na tela.',
    'Tudo o que já estava cadastrado nos podcasts continua lá.',
  ] },
  { versao: '1.2.0', data: '2026-12-18', tipo: 'melhoria', titulo: 'Controle de versão', itens: [
    'Novo menu Sistema, com a versão atual e a lista de melhorias de cada versão.',
    'A versão em uso aparece no rodapé de todas as páginas.',
    'Cada versão publicada fica marcada no GitHub, para consulta ou para voltar atrás se preciso.',
  ] },
  { versao: '1.1.0', data: '2026-12-16', tipo: 'melhoria', titulo: 'Endereço novo', itens: [
    'O sistema passou a ter um endereço mais simples: comunicabbasset.web.app.',
    'O endereço antigo, no GitHub, continua funcionando como cópia.',
    'A publicação no endereço novo é automática e não depende de senha ou chave guardada.',
  ] },
  { versao: '1.0.1', data: '2026-12-16', tipo: 'correcao', titulo: 'Sem telas desatualizadas', itens: [
    'O navegador deixou de mostrar partes de versões antigas do site depois de uma atualização.',
  ] },
  { versao: '1.0.0', data: '2026-12-16', tipo: 'grande', titulo: 'Sistema no ar para a equipe', itens: [
    'A agenda passou a ficar online e é a mesma para todos da equipe.',
    'Login com conta Google ou com e-mail e senha.',
    'Menu Equipe, para administradores definirem quem edita e quem só visualiza.',
  ] },
  { versao: '0.2.0', data: '2026-12-16', tipo: 'melhoria', titulo: 'Clipping automático', itens: [
    'Robô que busca notícias sobre a BB Asset a cada 3 horas, nos feeds dos veículos e no GDELT.',
    'Filtros por período, termo e veículo, e botão para copiar o clipping.',
  ] },
  { versao: '0.1.0', data: '2026-12-16', tipo: 'grande', titulo: 'Primeira versão', itens: [
    'Base do sistema em módulos, pronta para receber novas áreas da comunicação.',
    'Agenda dos podcasts Mercado Delas e Investir a Fundo: convidados, data, assunto e status.',
  ] },
];
