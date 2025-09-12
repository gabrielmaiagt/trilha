import type { Mold, Category, BonusItem } from './types';
import { FileText, Link as LinkIcon, Download } from 'lucide-react';

export const categories: Category[] = [
  { id: 'basicos', name: 'Básicos' },
  { id: 'letras', name: 'Letras' },
  { id: 'numeros', name: 'Números' },
  { id: 'animais', name: 'Animais' },
  { id: 'datas', name: 'Datas Comemorativas' },
  { id: 'infantil', name: 'Infantil' },
  { id: 'bebe', name: 'Bebê' },
  { id: 'lacos-flores', name: 'Laços & Flores' },
];

export const molds: Mold[] = [
  {
    id: 'raposa-minimalista',
    title: 'Raposa Minimalista',
    categoryId: 'animais',
    difficulty: 1,
    timeMin: 25,
    tags: ['Iniciante', 'Rápido'],
    previewUrl: 'https://picsum.photos/seed/mold1/400/300',
    fileUrl: '/molds/raposa-minimalista.pdf',
  },
  {
    id: 'coracao-classico',
    title: 'Coração Clássico',
    categoryId: 'basicos',
    difficulty: 1,
    timeMin: 15,
    tags: ['Iniciante', 'Rápido'],
    previewUrl: 'https://picsum.photos/seed/mold2/400/300',
    fileUrl: '/molds/coracao-classico.pdf',
  },
  {
    id: 'estrela-cadente',
    title: 'Estrela Cadente',
    categoryId: 'basicos',
    difficulty: 2,
    timeMin: 30,
    tags: ['Intermediário', '30min'],
    previewUrl: 'https://picsum.photos/seed/mold3/400/300',
    fileUrl: '/molds/estrela-cadente.pdf',
  },
  {
    id: 'letra-cursiva-a',
    title: 'Letra Cursiva A',
    categoryId: 'letras',
    difficulty: 2,
    timeMin: 20,
    tags: ['Intermediário'],
    previewUrl: 'https://picsum.photos/seed/mold4/400/300',
    fileUrl: '/molds/letra-a.pdf',
  },
  {
    id: 'numero-cinco',
    title: 'Número Cinco',
    categoryId: 'numeros',
    difficulty: 1,
    timeMin: 10,
    tags: ['Iniciante', 'Rápido'],
    previewUrl: 'https://picsum.photos/seed/mold5/400/300',
    fileUrl: '/molds/numero-5.pdf',
  },
  {
    id: 'elefante-bebe',
    title: 'Elefante Bebê',
    categoryId: 'animais',
    difficulty: 3,
    timeMin: 45,
    tags: ['Avançado'],
    previewUrl: 'https://picsum.photos/seed/mold6/400/300',
    fileUrl: '/molds/elefante-bebe.pdf',
  },
  {
    id: 'arvore-de-natal',
    title: 'Árvore de Natal',
    categoryId: 'datas',
    difficulty: 2,
    timeMin: 35,
    tags: ['Intermediário', 'Natal'],
    previewUrl: 'https://picsum.photos/seed/mold7/400/300',
    fileUrl: '/molds/arvore-natal.pdf',
  },
  {
    id: 'coelho-pascoa',
    title: 'Coelho da Páscoa',
    categoryId: 'datas',
    difficulty: 2,
    timeMin: 30,
    tags: ['Intermediário', 'Páscoa'],
    previewUrl: 'https://picsum.photos/seed/mold8/400/300',
    fileUrl: '/molds/coelho-pascoa.pdf',
  },
  {
    id: 'chupeta-de-bebe',
    title: 'Chupeta de Bebê',
    categoryId: 'bebe',
    difficulty: 1,
    timeMin: 20,
    tags: ['Iniciante'],
    previewUrl: 'https://picsum.photos/seed/mold9/400/300',
    fileUrl: '/molds/chupeta-bebe.pdf',
  },
  {
    id: 'flor-simples',
    title: 'Flor Simples',
    categoryId: 'lacos-flores',
    difficulty: 1,
    timeMin: 15,
    tags: ['Iniciante', 'Rápido'],
    previewUrl: 'https://picsum.photos/seed/mold10/400/300',
    fileUrl: '/molds/flor-simples.pdf',
  },
  {
    id: 'laco-delicado',
    title: 'Laço Delicado',
    categoryId: 'lacos-flores',
    difficulty: 2,
    timeMin: 25,
    tags: ['Intermediário'],
    previewUrl: 'https://picsum.photos/seed/mold11/400/300',
    fileUrl: '/molds/laco-delicado.pdf',
  },
  {
    id: 'foguete-espacial',
    title: 'Foguete Espacial',
    categoryId: 'infantil',
    difficulty: 3,
    timeMin: 50,
    tags: ['Avançado'],
    previewUrl: 'https://picsum.photos/seed/mold12/400/300',
    fileUrl: '/molds/foguete-espacial.pdf',
  },
];

export const bonusItems: BonusItem[] = [
  {
    id: 'guia-rapido',
    title: 'Guia Rápido (PDF)',
    description: 'Um guia completo para iniciar no mundo do tricotin.',
    url: '/bonus/guia-rapido.pdf',
    type: 'pdf',
  },
  {
    id: 'checklist-impressao',
    title: 'Checklist de Impressão (PDF)',
    description: 'Garanta que suas impressões saiam perfeitas todas as vezes.',
    url: '/bonus/checklist-impressao.pdf',
    type: 'pdf',
  },
  {
    id: 'catalogo-visual',
    title: 'Catálogo Visual (PDF)',
    description: 'Todos os 100 moldes em um único arquivo para consulta rápida.',
    url: '/bonus/catalogo-visual.pdf',
    type: 'pdf',
  },
  {
    id: 'template-canva',
    title: 'Template no Canva (link)',
    description: 'Personalize suas próprias divulgações com nosso template exclusivo.',
    url: 'https://www.canva.com/', // Placeholder link
    type: 'link',
  },
  {
    id: 'entregavel-1',
    title: 'Molde Bônus 1 (PDF)',
    description: 'Arquivo PDF de um molde bônus para seus projetos.',
    url: 'https://drive.google.com/file/d/1I8HAeJ0MmBGTZp-rc2E-FJhzv9jewol8/view?usp=sharing',
    type: 'pdf',
  },
  {
    id: 'entregavel-2',
    title: 'Molde Bônus 2 (PDF)',
    description: 'Arquivo PDF de um molde bônus para seus projetos.',
    url: 'https://drive.google.com/file/d/1JImOZyZjMWSjlvBogFqbpBvPe4u70hIT/view?usp=sharing',
    type: 'pdf',
  },
  {
    id: 'entregavel-3',
    title: 'Molde Bônus 3 (PDF)',
    description: 'Arquivo PDF de um molde bônus para seus projetos.',
    url: 'https://drive.google.com/file/d/1N0SDlyPNe-5TDD8w7OXWvt4c2xoCrxjq/view?usp=sharing',
    type: 'pdf',
  },
  {
    id: 'entregavel-4',
    title: 'Molde Bônus 4 (PDF)',
    description: 'Arquivo PDF de um molde bônus para seus projetos.',
    url: 'https://drive.google.com/file/d/1SEXrBEPAkG1NOkqSnRwxyPh0SLKlXNAp/view?usp=sharing',
    type: 'pdf',
  },
  {
    id: 'entregavel-5',
    title: 'Molde Bônus 5 (PDF)',
    description: 'Arquivo PDF de um molde bônus para seus projetos.',
    url: 'https://drive.google.com/file/d/1T_X-SuI6jwHOOQSBgSj6IJItctqDZdDd/view?usp=sharing',
    type: 'pdf',
  },
  {
    id: 'entregavel-6',
    title: 'Molde Bônus 6 (PDF)',
    description: 'Arquivo PDF de um molde bônus para seus projetos.',
    url: 'https://drive.google.com/file/d/1UB6xCJQz1_KH_XJzv4tDTFMz9jzznbXB/view?usp=sharing',
    type: 'pdf',
  },
  {
    id: 'entregavel-7',
    title: 'Molde Bônus 7 (PDF)',
    description: 'Arquivo PDF de um molde bônus para seus projetos.',
    url: 'https://drive.google.com/file/d/1i0dITY2g9LmM0gVhwB70N_XeNktfHNOm/view?usp=sharing',
    type: 'pdf',
  },
  {
    id: 'entregavel-8',
    title: 'Molde Bônus 8 (PDF)',
    description: 'Arquivo PDF de um molde bônus para seus projetos.',
    url: 'https://drive.google.com/file/d/1kxce0t57cTbcSmLe3rMma7mCHPyUqkcj/view?usp=sharing',
    type: 'pdf',
  },
  {
    id: 'entregavel-9',
    title: 'Molde Bônus 9 (PDF)',
    description: 'Arquivo PDF de um molde bônus para seus projetos.',
    url: 'https://drive.google.com/file/d/1pMTdDq109GysJrUg6cVVq3Gxt4tCj-_7/view?usp=sharing',
    type: 'pdf',
  },
  {
    id: 'entregavel-10',
    title: 'Molde Bônus 10 (PDF)',
    description: 'Arquivo PDF de um molde bônus para seus projetos.',
    url: 'https://drive.google.com/file/d/1rvxG9KEyzGQx_12uxii4I6QY2a5_0WIG/view?usp=sharing',
    type: 'pdf',
  },
];


export const difficultyMap = {
  1: 'Iniciante',
  2: 'Intermediário',
  3: 'Avançado',
};

export const faqItems = [
    {
      question: "Como devo imprimir os moldes?",
      answer: "Para garantir o tamanho correto, imprima sempre em papel A4, com a escala em 100% (tamanho real). Desative qualquer opção de 'Ajustar à página' ou 'Reduzir para caber' na caixa de diálogo de impressão."
    },
    {
      question: "Qual papel é recomendado?",
      answer: "Recomendamos um papel com gramatura um pouco maior que o sulfite comum, como 90g/m² ou 120g/m², para maior durabilidade do molde. No entanto, o papel sulfite padrão de 75g/m² também funciona bem."
    },
    {
      question: "O que significam os níveis de dificuldade e tempo?",
      answer: "Os níveis (Iniciante, Intermediário, Avançado) indicam a complexidade das curvas e dobras. O tempo é uma estimativa para um artesão com prática média. Não se preocupe se levar mais tempo no início!"
    },
    {
      question: "Como posso organizar os arquivos?",
      answer: "Sugerimos criar pastas por categoria (Animais, Letras, etc.) no seu computador ou serviço de nuvem para encontrar facilmente o que precisa. Você também pode usar o Catálogo Visual (disponível na página de Bônus) para referência rápida."
    },
    {
      question: "Posso vender as peças de tricotin que faço com estes moldes?",
      answer: "Sim! Você tem permissão para vender as peças físicas que produzir usando nossos moldes. Apenas a redistribuição ou venda dos arquivos digitais (PDFs) é proibida."
    },
    {
      question: "Como entro em contato para suporte?",
      answer: "Se precisar de ajuda, você pode nos enviar um e-mail para suporte@exemplo.com ou nos chamar no WhatsApp através deste link: https://wa.me/5511999999999. (Links de exemplo)"
    }
]
