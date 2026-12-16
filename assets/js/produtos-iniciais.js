// ============================================================
// RJ Terapia — 10 produtos/serviços iniciais (seed)
//
// São itens de catálogo editáveis, NÃO perfis de pessoas:
// sem preço inventado (preco: null = "sob consulta") e sem
// WhatsApp. Depois de importados pelo admin, viram anúncios
// normais: editar, excluir, publicar/ocultar, trocar foto,
// texto e preço.
//
// - "id" é um slug estável: a importação usa esse ID no
//   Firestore e pula itens que já existirem (sem duplicar).
// - Enquanto o Firebase não estiver configurado, a vitrine
//   mostra estes itens como PRÉVIA, com aviso honesto.
// - Com o Firebase configurado, a vitrine lê só o Firestore:
//   o seed nunca "ressuscita" um item excluído sozinho.
// ============================================================

export const PRODUTOS_INICIAIS = [
  {
    id: "servico-massagem-relaxante",
    nome: "Massagem Relaxante",
    servico: "Relaxamento",
    bairro: "",
    cidade: "Rio de Janeiro",
    descricaoCurta:
      "Toques suaves e contínuos para aliviar o estresse, soltar a musculatura e desacelerar a mente.",
    descricaoCompleta:
      "Sessão de massagem com manobras suaves e ritmo constante, pensada para quem busca relaxamento profundo e alívio das tensões do dia a dia. Ideal para reduzir a sensação de estresse, melhorar a qualidade do descanso e sair da sessão com o corpo mais leve. A intensidade é ajustada ao seu conforto durante todo o atendimento.",
    preco: null,
    duracao: "60 min (sugerido)",
    horario: "",
    whatsapp: null,
    tags: ["relaxamento", "antiestresse", "bem-estar"],
    imagemUrl: "assets/img/ficticias/prestadora-01-relaxante.webp",
    imagemPath: null,
    ordem: 1,
    destaque: true,
    verificado: false,
    publicado: true,
  },
  {
    id: "servico-drenagem-linfatica",
    nome: "Drenagem Linfática",
    servico: "Drenagem",
    bairro: "",
    cidade: "Rio de Janeiro",
    descricaoCurta:
      "Manobras leves e ritmadas que estimulam a circulação e ajudam a reduzir a sensação de inchaço.",
    descricaoCompleta:
      "Técnica manual suave, com movimentos leves e direcionados, que estimula o sistema linfático e auxilia o corpo a eliminar o excesso de líquidos. Muito procurada por quem sente pernas pesadas, retenção de líquido ou quer um cuidado complementar no pós-operatório (com liberação médica). Pressão sempre leve, sem dor.",
    preco: null,
    duracao: "60 min (sugerido)",
    horario: "",
    whatsapp: null,
    tags: ["inchaço", "circulação", "leveza"],
    imagemUrl: "assets/img/ficticias/prestadora-02-drenagem.webp",
    imagemPath: null,
    ordem: 2,
    destaque: true,
    verificado: false,
    publicado: true,
  },
  {
    id: "servico-massagem-terapeutica",
    nome: "Massagem Terapêutica",
    servico: "Terapêutica",
    bairro: "",
    cidade: "Rio de Janeiro",
    descricaoCurta:
      "Trabalho focado nas regiões de dor e tensão, como costas, pescoço e ombros.",
    descricaoCompleta:
      "Atendimento voltado para pontos de tensão e desconforto muscular, com avaliação inicial das regiões mais sobrecarregadas (costas, cervical, ombros, lombar). Combina manobras profundas e alongamentos suaves para recuperar mobilidade e aliviar a sensação de rigidez. A pressão é combinada com você, sem ultrapassar o seu limite.",
    preco: null,
    duracao: "60 min (sugerido)",
    horario: "",
    whatsapp: null,
    tags: ["dor muscular", "costas", "tensão"],
    imagemUrl: "assets/img/ficticias/prestadora-03-terapeutica.webp",
    imagemPath: null,
    ordem: 3,
    destaque: true,
    verificado: false,
    publicado: true,
  },
  {
    id: "servico-shiatsu",
    nome: "Shiatsu",
    servico: "Terapia oriental",
    bairro: "",
    cidade: "Rio de Janeiro",
    descricaoCurta:
      "Pressão com os dedos em pontos do corpo, técnica oriental para equilibrar energia e relaxar.",
    descricaoCompleta:
      "Técnica de origem japonesa que aplica pressão com dedos, palmas e cotovelos em pontos específicos ao longo do corpo, buscando equilibrar o fluxo de energia e liberar tensões acumuladas. A sessão costuma ser feita com roupa confortável, sobre tatame ou maca, e trabalha o corpo de forma integrada.",
    preco: null,
    duracao: "50 min (sugerido)",
    horario: "",
    whatsapp: null,
    tags: ["oriental", "pontos de pressão", "equilíbrio"],
    imagemUrl: "assets/img/ficticias/prestadora-04-shiatsu.webp",
    imagemPath: null,
    ordem: 4,
    destaque: false,
    verificado: false,
    publicado: true,
  },
  {
    id: "servico-reflexologia-podal",
    nome: "Reflexologia Podal",
    servico: "Reflexologia",
    bairro: "",
    cidade: "Rio de Janeiro",
    descricaoCurta:
      "Estímulo de pontos reflexos nos pés para relaxar o corpo inteiro e aliviar o cansaço.",
    descricaoCompleta:
      "Massagem terapêutica concentrada nos pés, estimulando pontos reflexos que se relacionam com diferentes regiões do corpo. É uma opção acolhedora para quem passa o dia em pé, sente os pés cansados ou prefere um atendimento sem massagem no corpo todo. Sensação de leveza e relaxamento geral ao final.",
    preco: null,
    duracao: "40 min (sugerido)",
    horario: "",
    whatsapp: null,
    tags: ["pés", "relaxamento", "cansaço"],
    imagemUrl: "assets/img/ficticias/prestadora-05-reflexologia.webp",
    imagemPath: null,
    ordem: 5,
    destaque: false,
    verificado: false,
    publicado: true,
  },
  {
    id: "servico-massagem-pedras-quentes",
    nome: "Massagem com Pedras Quentes",
    servico: "Relaxamento",
    bairro: "",
    cidade: "Rio de Janeiro",
    descricaoCurta:
      "Pedras aquecidas combinadas à massagem para um relaxamento profundo e aconchegante.",
    descricaoCompleta:
      "Pedras lisas e aquecidas são posicionadas e deslizadas sobre o corpo junto às manobras de massagem. O calor ajuda a soltar a musculatura tensa e potencializa a sensação de relaxamento, sendo muito procurada em dias frios ou por quem acumula tensão nas costas. A temperatura é monitorada o tempo todo para o seu conforto e segurança.",
    preco: null,
    duracao: "70 min (sugerido)",
    horario: "",
    whatsapp: null,
    tags: ["calor", "relaxamento profundo", "costas"],
    imagemUrl: "assets/img/ficticias/prestadora-06-pedras-quentes.webp",
    imagemPath: null,
    ordem: 6,
    destaque: false,
    verificado: false,
    publicado: true,
  },
  {
    id: "servico-ventosaterapia",
    nome: "Ventosaterapia",
    servico: "Terapia complementar",
    bairro: "",
    cidade: "Rio de Janeiro",
    descricaoCurta:
      "Copos de sucção sobre a pele para soltar a musculatura e estimular a circulação local.",
    descricaoCompleta:
      "Aplicação de copos que criam sucção suave sobre a pele, técnica complementar usada para aliviar tensão muscular, melhorar a circulação local e auxiliar na recuperação de regiões sobrecarregadas. Pode deixar marcas temporárias na pele, que somem em alguns dias — tudo é explicado antes da sessão para você decidir com tranquilidade.",
    preco: null,
    duracao: "40 min (sugerido)",
    horario: "",
    whatsapp: null,
    tags: ["sucção", "circulação", "tensão muscular"],
    imagemUrl: "assets/img/ficticias/prestadora-07-ventosaterapia.webp",
    imagemPath: null,
    ordem: 7,
    destaque: false,
    verificado: false,
    publicado: true,
  },
  {
    id: "servico-massagem-desportiva",
    nome: "Massagem Desportiva",
    servico: "Esportiva",
    bairro: "",
    cidade: "Rio de Janeiro",
    descricaoCurta:
      "Para quem treina: preparação e recuperação muscular, com foco em desempenho e prevenção.",
    descricaoCompleta:
      "Atendimento voltado a praticantes de atividade física, com manobras mais firmes e direcionadas aos grupos musculares mais exigidos no treino. Pode ser feita antes da prática, para preparar a musculatura, ou depois, para acelerar a recuperação e aliviar a sensação de rigidez. Conte qual é o seu esporte para o foco ser ajustado.",
    preco: null,
    duracao: "50 min (sugerido)",
    horario: "",
    whatsapp: null,
    tags: ["esporte", "recuperação", "treino"],
    imagemUrl: "assets/img/ficticias/prestadora-08-desportiva.webp",
    imagemPath: null,
    ordem: 8,
    destaque: false,
    verificado: false,
    publicado: true,
  },
  {
    id: "servico-liberacao-miofascial",
    nome: "Liberação Miofascial",
    servico: "Terapêutica",
    bairro: "",
    cidade: "Rio de Janeiro",
    descricaoCurta:
      "Pressão sustentada sobre a fáscia para devolver mobilidade e soltar pontos de rigidez.",
    descricaoCompleta:
      "Técnica que aplica pressão lenta e sustentada sobre a fáscia — o tecido que envolve os músculos — para liberar aderências e pontos de rigidez que limitam o movimento. Muito indicada para quem sente o corpo “travado”, tem postura sobrecarregada pelo trabalho ou treina com frequência. A intensidade é progressiva e respeita o seu limite.",
    preco: null,
    duracao: "50 min (sugerido)",
    horario: "",
    whatsapp: null,
    tags: ["mobilidade", "rigidez", "postura"],
    imagemUrl: "assets/img/ficticias/prestadora-09-miofascial.webp",
    imagemPath: null,
    ordem: 9,
    destaque: false,
    verificado: false,
    publicado: true,
  },
  {
    id: "servico-quick-massage",
    nome: "Quick Massage",
    servico: "Massagem rápida",
    bairro: "",
    cidade: "Rio de Janeiro",
    descricaoCurta:
      "Sessão curta e revigorante em cadeira especial, perfeita para a pausa do trabalho.",
    descricaoCompleta:
      "Massagem rápida feita em cadeira ergonômica, com foco em costas, ombros, pescoço e braços — as regiões que mais acumulam tensão na rotina de trabalho. Não precisa tirar a roupa nem de preparo especial: em poucos minutos você volta para o dia mais leve e disposto. Ótima também para eventos e empresas.",
    preco: null,
    duracao: "15 a 20 min (sugerido)",
    horario: "",
    whatsapp: null,
    tags: ["rápida", "trabalho", "cadeira"],
    imagemUrl: "assets/img/ficticias/prestadora-10-quick-massage.webp",
    imagemPath: null,
    ordem: 10,
    destaque: false,
    verificado: false,
    publicado: true,
  },
];
