/** Lecture 4: sources for the student. Rows T1-T9 of docs/research-lecture-4.md are named in the comments. */
export const SOURCES = [
  { group: 'Данные проекта', items: [
    // T1
    { ref: 'Евростат. Persons participating in cultural or sport activities, таблица ilc_scp03.', url: 'https://ec.europa.eu/eurostat/databrowser/view/ilc_scp03/default/table', note: 'Опрос людей от 16 лет. Отсюда файл evrostat_muzei.csv.' },
    // T2
    { ref: 'Государственное агентство данных Литвы. Показатель S3R321, число посещений музеев на 100 жителей.', url: 'https://osp.stat.gov.lt/', note: 'Отсюда файл posetiteli.csv. На сайте ищите показатель по названию.' },
  ] },
  { group: 'Указания, навыки и плагины', items: [
    // T4
    { ref: 'AGENTS.md. Открытый формат указаний для агентов.', url: 'https://agents.md/', note: 'Как записывают указания и какие программы их читают.' },
    // T5
    { ref: 'Agent Skills. Открытый стандарт навыков.', url: 'https://agentskills.io/', note: 'Из чего состоит файл SKILL.md.' },
    // T6
    { ref: 'Anthropic. Claude Code, документация. Навыки, команды и плагины.', url: 'https://code.claude.com/docs/en/skills', note: 'На английском языке.' },
    // T7
    { ref: 'OpenAI. Codex, документация. Приложение, навыки и плагины.', url: 'https://developers.openai.com/codex/skills', note: 'На английском языке.' },
    // T8
    { ref: 'Model Context Protocol. Стандарт подключений.', url: 'https://modelcontextprotocol.io/', note: 'О нём шла речь в лекции 3.' },
  ] },
  { group: 'Hermes и bb', items: [
    // T3
    { ref: 'Nous Research. Hermes Agent, документация.', url: 'https://hermes-agent.nousresearch.com/docs/', note: 'На английском языке. Здесь же описана установка на свой компьютер.' },
    // T9
    { ref: 'Nous Research. Hermes Agent, субагенты.', url: 'https://hermes-agent.nousresearch.com/docs/user-guide/features/delegation', note: 'Что помощник видит и что возвращает.' },
    { ref: 'Nous Research. Hermes Agent, задачи по расписанию.', url: 'https://hermes-agent.nousresearch.com/docs/user-guide/features/cron', note: 'На английском языке.' },
    // T12
    { ref: 'DeepSeek. Политика конфиденциальности.', url: 'https://cdn.deepseek.com/policies/en-US/deepseek-privacy-policy.html', note: 'Где хранятся данные. На английском языке.' },
    // T10
    { ref: 'bb. Программа, которая управляет несколькими агентами.', url: 'https://github.com/get-bb/bb', note: 'Версия для Windows в декабре 2026 года пробная.' },
  ] },
];
