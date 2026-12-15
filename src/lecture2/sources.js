/**
 * Lecture 2: sources the lecture names, for the student to follow. Rows L1-L88 of
 * docs/research-lecture-2.md are named in the comments. Addresses are plain text, so the offline
 * page makes no requests. Russian notes, English bibliographic data as published.
 */

export const SOURCES = [
  { group: 'Как устроены языковые модели', items: [
    // L10
    { ref: 'Karpathy A. Deep Dive into LLMs like ChatGPT. Видеолекция, 2025.', url: 'https://www.youtube.com/watch?v=7xTGNNLPyMI', note: 'Трёхчасовой рассказ о том же пути, от текстов из интернета до рассуждающих моделей. Основа прошлогодней версии этой лекции.' },
    { ref: 'Vaswani A. et al. Attention Is All You Need // NeurIPS 2017. arXiv 1706.03762.', url: 'https://arxiv.org/abs/1706.03762', note: 'Статья, где появилось устройство трансформер и механизм внимания.' },
    { ref: 'Mikolov T. et al. Efficient Estimation of Word Representations in Vector Space. arXiv 1301.3781, 2013.', url: 'https://arxiv.org/abs/1301.3781', note: 'Слова как точки в пространстве, работа word2vec.' },
    { ref: 'Qwen Team. Qwen3 Technical Report. arXiv 2505.09388, 2025.', url: 'https://arxiv.org/abs/2505.09388', note: 'Открытые модели, ответы которых показаны на рисунках лекции.' },
  ] },
  { group: 'Токены и языки', items: [
    // L11, L12
    { ref: 'Petrov A., La Malfa E., Torr P., Bibi A. Language Model Tokenizers Introduce Unfairness Between Languages // NeurIPS 2023.', url: 'https://arxiv.org/abs/2305.15425', note: 'Сколько токенов нужно одному тексту на двухстах языках.' },
    { ref: 'Common Crawl. Statistics of Common Crawl Monthly Archives. Languages.', url: 'https://commoncrawl.github.io/cc-crawl-statistics/plots/languages', note: 'Доли языков в каждом обходе интернета.' },
  ] },
  { group: 'Библиотека для обучения и право', items: [
    // L1, L2, L5, L57, L58
    { ref: 'Llama Team, Meta. The Llama 3 Herd of Models. arXiv 2407.21783, 2024.', url: 'https://arxiv.org/abs/2407.21783', note: 'Как собирали и чистили обучающий набор.' },
    { ref: 'Penedo G. et al. The FineWeb Datasets: Decanting the Web for the Finest Text Data at Scale. arXiv 2406.17557, 2024.', url: 'https://arxiv.org/abs/2406.17557', note: 'Открытый набор текстов из 96 обходов интернета.' },
    { ref: 'Institutional Data Initiative, Harvard. Institutional Books 1.0. 2025.', url: 'https://huggingface.co/datasets/institutional/institutional-books-1.0', note: '983 тысячи томов из библиотек Гарварда, на условиях раннего доступа для некоммерческого использования.' },
    { ref: 'Pleias. Common Corpus. 2024–2025.', url: 'https://huggingface.co/blog/Pclanglais/common-corpus', note: 'Открытый набор текстов без авторских прав или под открытыми лицензиями.' },
    // L53, L54, L59
    { ref: 'Bartz v. Anthropic, No. 3:24-cv-05417 (N.D. Cal.). Решение судьи У. Олсапа от 23 июня 2025 года, мировое соглашение сентября 2025 года, окончательно утверждено 20 июля 2026 года.', url: 'https://news.bloomberglaw.com/ip-law/anthropic-authors-1-5-billion-deal-receives-final-approval', note: 'Можно ли обучать модели на книгах.' },
    { ref: 'Kadrey v. Meta Platforms, 788 F. Supp. 3d (N.D. Cal. 2025). Решение судьи В. Чабрии от 25 июня 2025 года.', url: 'https://www.copyright.gov/fair-use/summaries/Kadrey-v-Meta-Platforms-Inc-788-F-Supp-3d-1028-ND-Cal-2025.pdf', note: 'Другой судья, другие доводы. Краткое изложение Бюро авторского права США.' },
    { ref: 'GEMA v. OpenAI. Земельный суд Мюнхена I, 11 ноября 2025 года, 42 O 14139/24.', url: 'https://merlin.obs.coe.int/article/10428', note: 'Первое решение в Европе о том, что модель нарушила авторское право, запомнив тексты песен.' },
    { ref: 'Nasjonalbiblioteket, Kopinor. Agreement on the use of copyright-protected material in the training of Norwegian language models. 2025.', url: 'https://kopinor.no/wp-content/uploads/2026/02/Agreement-on-the-use-of-copyright-protected-material-in-the-training-of-Norwegian-language-models.pdf', note: 'Договор национальной библиотеки с правообладателями.' },
  ] },
  { group: 'Модели для своих языков', items: [
    { ref: 'Nakvosas A., Daniušis P., Mulevičius V. Open Llama2 Model for the Lithuanian Language. arXiv 2408.12963, 2024.', url: 'https://arxiv.org/abs/2408.12963', note: 'Открытые литовские модели компании Neurotechnology.' },
    { ref: 'Moura Ramos M., Alves D. M., Gisserot-Boukhlef H. et al. EuroLLM-22B. Technical Report. arXiv 2602.05879, 2026.', url: 'https://arxiv.org/abs/2602.05879', note: 'Открытая модель для всех 24 официальных языков Евросоюза.' },
  ] },
  { group: 'Модели прошлого', items: [
    // L61, L62, L63
    { ref: 'Göttlich D., Loibner D., Jiang G., Voth H.-J. History LLMs (Ranke-4B). Университеты Цюриха и Кёльна, 2025.', url: 'https://github.com/DGoettlich/history-llms', note: 'Модели, обученные только на текстах до определённого года.' },
    { ref: 'Kocur S. Wieszcz-XIX. arXiv 2610.10592, 2026.', url: 'https://arxiv.org/abs/2610.10592', note: 'Модели на польских текстах 1800–1918 годов.' },
  ] },
  { group: 'Ассистенты, рассуждение и агенты', items: [
    // L16, L17, L21
    { ref: 'Ouyang L. et al. Training language models to follow instructions with human feedback. arXiv 2203.02155, 2022.', url: 'https://arxiv.org/abs/2203.02155', note: 'Как из базовой модели делают ассистента.' },
    { ref: 'Bai Y. et al. Constitutional AI: Harmlessness from AI Feedback. Anthropic, 2022.', url: 'https://www.anthropic.com/research/constitutional-ai-harmlessness-from-ai-feedback', note: 'Обучение по списку принципов вместо оценок людей.' },
    { ref: 'DeepSeek-AI. DeepSeek-R1 incentivizes reasoning in LLMs through reinforcement learning // Nature. 2025. Vol. 645. P. 633–638.', url: 'https://arxiv.org/abs/2501.12948', note: 'Рассуждение, выученное на задачах с проверяемым ответом.' },
    // L24, L26
    { ref: 'Anthropic. Building effective agents. 2024.', url: 'https://www.anthropic.com/engineering/building-effective-agents', note: 'Что называют агентом.' },
    { ref: 'Model Context Protocol. Открытый стандарт подключения инструментов к моделям. 2024.', url: 'https://modelcontextprotocol.io', note: 'Как модели подключают к каталогам и базам данных.' },
    // L30, L32
    { ref: 'Kwa T. et al. Measuring AI Ability to Complete Long Tasks. METR, arXiv 2503.14499, 2025.', url: 'https://arxiv.org/abs/2503.14499', note: 'Как измеряют длину задач, которые решают агенты.' },
    { ref: 'METR. Time horizons of frontier AI models. Обновляемая страница.', url: 'https://metr.org/time-horizons/', note: 'Последние измерения с доверительными интервалами.' },
  ] },
  { group: 'Ошибки и проверка', items: [
    // L40, L41
    { ref: 'Kalai A. T., Nachum O., Vempala S. S., Zhang E. Why Language Models Hallucinate. arXiv 2509.04664, 2025.', url: 'https://arxiv.org/abs/2509.04664', note: 'Почему модели уверенно ошибаются.' },
    // L45
    { ref: 'Topaz M. et al. Research letter // The Lancet. 2026. 7 May. Пересказ в Retraction Watch.', url: 'https://retractionwatch.com/2026-05-07/one-in-277-pubmed-indexed-papers-in-2026-shows-fabricated-references-says-analysis/', note: 'Сколько статей ссылаются на несуществующие работы.' },
    // L42
    { ref: 'Jaźwińska K., Chandrasekar A. AI Search Has A Citation Problem // Columbia Journalism Review, Tow Center. 2025.', url: 'https://www.cjr.org/tow_center/we-compared-eight-ai-search-engines-theyre-all-bad-at-citing-news.php', note: 'Как поисковые сервисы с ИИ указывают источники.' },
    // L46-L49
    { ref: 'Anthropic. Tracing the thoughts of a large language model. 2025.', url: 'https://www.anthropic.com/research/tracing-thoughts-language-model', note: 'Что видно внутри модели и почему её объяснениям себя нельзя верить на слово.' },
  ] },
];
