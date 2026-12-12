/*
 * CONTEÚDO DO SITE — edite aqui.
 *
 * Regra: dados profissionais (nome, OAB, endereço, telefone, e-mail, WhatsApp, redes sociais,
 * números institucionais) só devem ser preenchidos com informações reais fornecidas pelo escritório.
 * Campos vazios simplesmente não aparecem no site.
 */

export const site = {
  firm: {
    name: 'Advocacia', // >>> TROCAR: nome do escritório
    descriptor: 'Escritório de advocacia',
    responsible: '', // ex.: 'Dra. Nome Sobrenome' (advogada responsável)
    oab: '', // ex.: 'OAB/UF 000.000'
    registration: '', // ex.: registro da sociedade de advogados na OAB, se houver
  },

  contact: {
    email: '', // ex.: 'contato@seudominio.com.br'
    phone: '', // ex.: '(11) 3000-0000'
    whatsapp: '', // só dígitos, com DDI e DDD, ex.: '5511900000000' — ativa os botões de WhatsApp
    whatsappMessage: 'Olá! Gostaria de agendar uma conversa com o escritório.',
    address: '', // ex.: 'Av. Exemplo, 1000 — Sala 101 · Cidade/UF'
    hours: '', // ex.: 'Segunda a sexta, das 9h às 18h'
    // Para onde o formulário envia (POST JSON). Ex.: endpoint do Formspree ou de um backend próprio.
    // Sem endpoint: se houver e-mail, o formulário abre o app de e-mail com a mensagem pronta.
    formEndpoint: '',
  },

  // ex.: [{ label: 'Instagram', url: 'https://instagram.com/seuperfil' }]
  social: [],

  // index = número do capítulo (o mesmo das etiquetas "§" e do contador da página)
  nav: [
    { href: '#escritorio', label: 'Escritório', index: '03' },
    { href: '#atuacao', label: 'Atuação', index: '04' },
    { href: '#diferenciais', label: 'Diferenciais', index: '05' },
    { href: '#contato', label: 'Contato', index: '06' },
  ],

  opening: {
    // [texto normal, texto em destaque]
    title: [
      ['Advocacia com', 'estratégia.'],
      ['Resultados com', 'propósito.'],
    ],
    subtitle: 'Excelência jurídica, atuação estratégica e compromisso com cada cliente.',
    primary: { label: 'Conheça nosso escritório', href: '#escritorio' },
    secondary: { label: 'Fale com um advogado', href: '#contato' },
  },

  hero: {
    eyebrow: 'Advocacia estratégica',
    title: ['Defendemos seus direitos.', 'Construímos caminhos.'],
    text: 'Atuação jurídica pautada pela ética, transparência e excelência técnica.',
    cta: { label: 'Agende uma consulta', href: '#contato' },
    caption: 'Fig. 01 — Equilíbrio',
    hint: 'Mova o cursor perto da balança',
  },

  about: {
    label: 'O escritório',
    title: ['Conhecimento jurídico.', 'Compromisso humano.'],
    text: 'Nosso escritório combina conhecimento técnico, visão estratégica e atendimento personalizado para oferecer soluções jurídicas alinhadas às necessidades de cada cliente.',
    // Foto institucional real (ex.: '/escritorio.webp', colocada em /public). Vazio = composição gráfica.
    image: '',
    imageAlt: '',
    caption: 'Fig. 02 — O escritório',
    // Indicadores animados: preencha SOMENTE com dados reais. Ex.: { value: 12, suffix: '', label: 'anos de atuação' }
    stats: [],
  },

  areas: {
    label: 'Áreas de atuação',
    title: 'Áreas de atuação',
    intro: 'Frentes em que o escritório pode orientar e atuar. Selecione uma área para conhecer a abordagem.',
    // Áreas demonstrativas: confirme com o advogado responsável antes de publicar.
    items: [
      {
        id: 'civil',
        name: 'Direito Civil',
        summary: 'Contratos, obrigações, responsabilidade civil e a defesa de direitos nas relações entre pessoas e empresas.',
        topics: ['Contratos e obrigações', 'Responsabilidade civil e indenizações', 'Cobranças e execuções', 'Sucessões e inventários'],
      },
      {
        id: 'empresarial',
        name: 'Direito Empresarial',
        summary: 'Estruturação societária, contratos empresariais e orientação jurídica para as decisões do negócio.',
        topics: ['Constituição e alterações societárias', 'Contratos empresariais', 'Acordos de sócios', 'Prevenção de litígios'],
      },
      {
        id: 'trabalhista',
        name: 'Direito Trabalhista',
        summary: 'Orientação preventiva e atuação em demandas decorrentes das relações de trabalho.',
        topics: ['Consultoria preventiva', 'Reclamações trabalhistas', 'Verbas rescisórias', 'Acordos e negociações'],
      },
      {
        id: 'familia',
        name: 'Direito de Família',
        summary: 'Divórcio, guarda, pensão alimentícia e partilha de bens, conduzidos com sensibilidade e discrição.',
        topics: ['Divórcio consensual e litigioso', 'Guarda e convivência', 'Pensão alimentícia', 'Partilha de bens'],
      },
      {
        id: 'imobiliario',
        name: 'Direito Imobiliário',
        summary: 'Compra e venda, locação, regularização de imóveis e análise de contratos imobiliários.',
        topics: ['Análise de contratos', 'Compra e venda', 'Locação', 'Regularização de imóveis'],
      },
      {
        id: 'consumidor',
        name: 'Direito do Consumidor',
        summary: 'Atuação em relações de consumo: cobranças indevidas, contratos e falhas na prestação de serviços.',
        topics: ['Cobranças indevidas', 'Vícios de produtos e serviços', 'Contratos de consumo', 'Negativação indevida'],
      },
    ],
  },

  differentials: {
    label: 'Diferenciais',
    title: ['Mais que orientação jurídica.', 'Uma estratégia para cada desafio.'],
    items: [
      {
        title: 'Atendimento personalizado',
        text: 'Cada caso parte da realidade de quem nos procura: escuta atenta, análise individual e acompanhamento próximo.',
      },
      {
        title: 'Transparência em cada etapa',
        text: 'Você acompanha o andamento, entende cada decisão e conhece os próximos passos.',
      },
      {
        title: 'Análise estratégica',
        text: 'Antes de agir, avaliamos riscos, alternativas e caminhos possíveis para definir a melhor condução.',
      },
      {
        title: 'Ética e responsabilidade',
        text: 'Atuação conforme o Código de Ética e Disciplina da OAB, com sigilo e respeito em todas as relações.',
      },
      {
        title: 'Comunicação clara',
        text: 'Orientações em linguagem acessível, sem jargões desnecessários, para decisões bem informadas.',
      },
    ],
  },

  contactSection: {
    label: 'Contato',
    title: 'Seu próximo passo começa com uma conversa.',
    text: 'Entre em contato para conhecer nossas possibilidades de atuação.',
    note: 'O envio de mensagem não estabelece relação entre advogado e cliente. Seus dados são usados apenas para responder ao seu contato.',
    whatsappLabel: 'Conversar pelo WhatsApp',
  },

  legal: {
    privacy: {
      title: 'Política de privacidade',
      body: [
        'Esta política descreve como são tratados os dados pessoais enviados por meio deste site, em conformidade com a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018).',
        'Dados coletados: nome, e-mail, telefone, assunto e mensagem informados voluntariamente no formulário de contato.',
        'Finalidade: responder ao seu contato e, quando for o caso, agendar um atendimento. Os dados não são vendidos nem compartilhados com terceiros para fins de publicidade.',
        'Armazenamento: os dados são mantidos apenas pelo tempo necessário para atender à solicitação e cumprir obrigações legais.',
        'Direitos do titular: você pode solicitar a confirmação do tratamento, o acesso, a correção ou a exclusão dos seus dados pelos canais de contato do escritório.',
        'Este site não utiliza cookies de rastreamento nem de publicidade.',
      ],
    },
    disclaimer: {
      title: 'Aviso de responsabilidade',
      body: [
        'As informações publicadas neste site têm caráter exclusivamente informativo e não constituem consulta, parecer ou orientação jurídica para casos concretos.',
        'O envio de mensagens pelo site não estabelece relação entre advogado e cliente. Cada situação exige análise individual por profissional habilitado.',
        'Este site observa as normas de publicidade da advocacia previstas no Código de Ética e Disciplina da OAB e no Provimento nº 205/2021 do Conselho Federal da OAB.',
        'As áreas de atuação apresentadas indicam frentes de trabalho do escritório e não correspondem a títulos de especialização.',
      ],
    },
  },
};

export const hasText = (v) => typeof v === 'string' && v.trim().length > 0;

export function whatsappUrl() {
  const n = (site.contact.whatsapp || '').replace(/\D/g, '');
  if (!n) return '';
  return `https://wa.me/${n}?text=${encodeURIComponent(site.contact.whatsappMessage || '')}`;
}
