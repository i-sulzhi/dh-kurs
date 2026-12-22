/**
 * Lecture 3: sources the lecture names, for the student to follow. Rows M1-M26 of
 * docs/research-lecture-3.md and L-rows of docs/research-lecture-2.md are named in the comments.
 * Addresses are plain text, so the offline page makes no requests.
 */

export const SOURCES = [
  { group: 'Пост-тренировка', items: [
    // M1
    { ref: 'Ouyang L. et al. Training language models to follow instructions with human feedback. arXiv 2203.02155, 2022.', url: 'https://arxiv.org/abs/2203.02155', note: 'InstructGPT, образцы, сравнения и модель награды. Отсюда числа раздела 3.2.' },
    // M3
    { ref: 'Rafailov R. et al. Direct Preference Optimization. arXiv 2305.18290, 2023.', url: 'https://arxiv.org/abs/2305.18290', note: 'Метод DPO, обучение на парах без судьи.' },
    // M2
    { ref: 'Gao L., Schulman J., Hilton J. Scaling Laws for Reward Model Overoptimization. arXiv 2210.10760, 2022.', url: 'https://arxiv.org/abs/2210.10760', note: 'Что бывает, если слишком сильно угождать судье.' },
    // M4
    { ref: 'OpenAI. Sycophancy in GPT-4o. 29 апреля 2025 года.', url: 'https://openai.com/index/sycophancy-in-gpt-4o/', note: 'Компания объясняет, почему отозвала льстивую модель.' },
    // M5
    { ref: 'Cheng M. et al. Sycophantic AI decreases prosocial intentions and promotes dependence. arXiv 2510.01395; Science, 2026.', url: 'https://arxiv.org/abs/2510.01395', note: 'Как часто 11 моделей одобряют поступки собеседника.' },
    // M27
    { ref: 'Sharma M. et al. Towards Understanding Sycophancy in Language Models. arXiv 2310.13548, 2023.', url: 'https://arxiv.org/abs/2310.13548', note: 'Почему предпочтения людей отчасти объясняют лесть.' },
    // M6
    { ref: 'Anthropic. Claude’s new constitution. Январь 2026 года.', url: 'https://www.anthropic.com/news/claude-new-constitution', note: 'Правила, по которым обучают Claude.' },
  ] },
  { group: 'Рассуждающие модели', items: [
    // M7
    { ref: 'Lambert N. et al. Tulu 3: Pushing Frontiers in Open Language Model Post-Training. arXiv 2411.15124, 2024.', url: 'https://arxiv.org/abs/2411.15124', note: 'Полный открытый рецепт пост-тренировки, здесь назван и метод RLVR.' },
    // M28
    { ref: 'Qwen Team. Qwen3 Technical Report. arXiv 2505.09388, 2025.', url: 'https://arxiv.org/abs/2505.09388', note: 'Модель, которая отвечает в этой лекции. Раздел 4.5 этого отчёта рассказывает, как маленькие модели учились у больших.' },
    // L21
    { ref: 'DeepSeek-AI. DeepSeek-R1. arXiv 2501.12948, 2025.', url: 'https://arxiv.org/abs/2501.12948', note: 'Как рассуждение закрепляется при обучении с проверяемой наградой.' },
    // M8
    { ref: 'Chen Y. et al. Reasoning Models Don’t Always Say What They Think. arXiv 2505.05410, 2025.', url: 'https://arxiv.org/abs/2505.05410', note: 'Опыт с подсказками из раздела 3.4.' },
  ] },
  { group: 'Инструменты и MCP', items: [
    // M10
    { ref: 'Schick T. et al. Toolformer: Language Models Can Teach Themselves to Use Tools. arXiv 2302.04761, 2023.', url: 'https://arxiv.org/abs/2302.04761', note: 'Модель учится решать, когда вызвать калькулятор или поиск.' },
    // M12, M13
    { ref: 'Model Context Protocol. Спецификация, версия 2026-07-28.', url: 'https://modelcontextprotocol.io/specification/2026-07-28', note: 'По ней написан учебный сервер раздела 3.6.' },
    // M29
    { ref: 'Linux Foundation. Agentic AI Foundation. 9 декабря 2025 года.', url: 'https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation', note: 'Фонд, которому передали MCP.' },
    // M23
    { ref: 'Linux Foundation. A2A Protocol Surpasses 150 Organizations. 9 апреля 2026 года.', url: 'https://www.linuxfoundation.org/press/a2a-protocol-surpasses-150-organizations-lands-in-major-cloud-platforms-and-sees-enterprise-production-use-in-first-year', note: 'О стандарте для переписки агентов.' },
    // M14
    { ref: 'open-museum-mcp. Сервер MCP к открытым музейным собраниям.', url: 'https://github.com/cfpramod/open-museum-mcp', note: 'Проект добровольца. Мы его не запускали.' },
  ] },
  { group: 'Агенты и оркестрация', items: [
    // M31
    { ref: 'Claude Code Docs. How Claude remembers your project.', url: 'https://code.claude.com/docs/en/memory', note: 'Файл указаний и заметки, которые программа ведёт сама.' },
    // M22
    { ref: 'Anthropic. Building effective agents. Декабрь 2024 года.', url: 'https://www.anthropic.com/engineering/building-effective-agents', note: 'Способы разделить работу из раздела 3.8.' },
    // M17
    { ref: 'Anthropic. Effective context engineering for AI agents. Сентябрь 2025 года.', url: 'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents', note: 'Окно контекста, сжатие, заметки.' },
    // M16
    { ref: 'Hong K., Troynikov A., Huber J. Context Rot. Chroma, 2025.', url: 'https://research.trychroma.com/context-rot', note: 'Как 18 моделей теряют точность, когда текст становится длиннее.' },
    // M15
    { ref: 'Agent Skills. Открытый формат навыков.', url: 'https://agentskills.io/', note: 'Как устроена папка навыка.' },
    // M20
    { ref: 'Anthropic. How we built our multi-agent research system. Июнь 2025 года.', url: 'https://www.anthropic.com/engineering/multi-agent-research-system', note: 'Рассказ компании о своей системе, отсюда расход токенов.' },
    // M21
    { ref: 'Towards a Science of Scaling Agent Systems. arXiv 2512.08296, 2025.', url: 'https://arxiv.org/abs/2512.08296', note: 'Когда команда агентов помогает и когда мешает. Препринт.' },
  ] },
  { group: 'Риски и работа с архивами', items: [
    // M33
    { ref: 'Debenedetti E. et al. AgentDojo. A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents. arXiv 2406.13352, 2024.', url: 'https://arxiv.org/abs/2406.13352', note: 'Сравнение, в котором более способные модели чаще поддавались чужим указаниям.' },
    { ref: 'Crosilla G., Klic L., Colavizza G. Benchmarking Large Language Models for Handwritten Text Recognition. arXiv 2503.15195, 2025.', url: 'https://arxiv.org/abs/2503.15195', note: 'Как большие модели и Transkribus читают почерк, раздел 3.9.' },
    // M25
    { ref: 'Nasr M. et al. The Attacker Moves Second. arXiv 2510.09023, 2025.', url: 'https://arxiv.org/abs/2510.09023', note: 'Как исследователи обошли двенадцать защит.' },
    // M26
    { ref: 'Willison S. The lethal trifecta for AI agents. 16 июня 2025 года.', url: 'https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/', note: 'О трёх опасных свойствах агента.' },
    // M24
    { ref: 'UC Berkeley Library. Agentic AI System for CIA FOIA Archives. 26 января 2026 года.', url: 'https://update.lib.berkeley.edu/2026/01/26/international-collaboration-vse-prague-ut-austin-uc-berkeley-builds-agentic-ai-system-for-cia-foia-archives/', note: 'Восемь агентов читают сводки о Чехословакии 1968 года.' },
  ] },
];
