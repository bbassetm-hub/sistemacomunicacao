// Plataformas, tipos de conteúdo e status da Programação. Para incluir ou renomear, edite só este arquivo.
// Não troque os ids (as chaves) depois de usar: os itens salvos apontam para eles.
//   etapa: nome da data de preparo (gravação ou produção), mostrada ao lado da data de publicação.
const PLATAFORMAS = {
  'investir-a-fundo': { nome: 'Investir a Fundo', grupo: 'Podcast', sigla: 'IaF', cor: '#1b57c4', etapa: 'Gravação',
    formatos: { episodio: 'Episódio', corte: 'Corte do episódio', especial: 'Episódio especial', 'ao-vivo': 'Ao vivo' } },
  'mercado-delas': { nome: 'Mercado Delas', grupo: 'Podcast', sigla: 'MD', cor: '#b01e5b', etapa: 'Gravação',
    formatos: { episodio: 'Episódio', corte: 'Corte do episódio', especial: 'Episódio especial', 'ao-vivo': 'Ao vivo' } },
  videos: { nome: 'Vídeos', grupo: 'Vídeos', sigla: 'Vídeo', cor: '#c2410c', etapa: 'Gravação',
    formatos: { video: 'Vídeo', shorts: 'Shorts', live: 'Live', serie: 'Episódio de série', institucional: 'Institucional' } },
  instagram: { nome: 'Instagram', grupo: 'Instagram', sigla: 'IG', cor: '#7c3aed', etapa: 'Produção',
    formatos: { post: 'Post', carrossel: 'Carrossel', reels: 'Reels', stories: 'Stories', live: 'Live', collab: 'Collab' } },
  linkedin: { nome: 'LinkedIn', grupo: 'LinkedIn', sigla: 'in', cor: '#0e7490', etapa: 'Produção',
    formatos: { texto: 'Post de texto', imagem: 'Post com imagem', carrossel: 'Carrossel (documento)', video: 'Vídeo', artigo: 'Artigo', newsletter: 'Newsletter', evento: 'Evento ou live' } },
};

// Na ordem do fluxo de trabalho.
const STATUS_PROGRAMACAO = {
  ideia: 'Ideia',
  producao: 'Em produção',
  aprovacao: 'Aguardando aprovação',
  confirmado: 'Confirmado',
  gravado: 'Gravado',
  agendado: 'Agendado',
  publicado: 'Publicado',
  cancelado: 'Cancelado',
};
