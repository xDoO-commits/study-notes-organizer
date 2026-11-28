console.log('app.js підключено');

const subjectNames = {
  math: 'Вища математика',
  web: 'Веб-застосування',
  databases: 'Бази даних',
  physics: 'Фізика',
  english: 'Англійська мова',
};

const notes = [
  { id: 1, subject: 'math', topic: 'Границі послідовностей', pages: 12, examSoon: true },
  { id: 2, subject: 'math', topic: 'Похідна функції', pages: 18, examSoon: true },
  { id: 3, subject: 'web', topic: 'Семантична розмітка HTML5', pages: 8, examSoon: false },
  { id: 4, subject: 'web', topic: 'Основи CSS', pages: 15, examSoon: false },
  { id: 5, subject: 'databases', topic: 'Реляційна модель', pages: 10, examSoon: true },
  { id: 6, subject: 'databases', topic: 'Основи SQL', pages: 22, examSoon: false },
  { id: 7, subject: 'physics', topic: 'Закони Ньютона', pages: 9, examSoon: false },
  { id: 8, subject: 'english', topic: 'Present Perfect', pages: 5, examSoon: false },
];

// рахує скільки конспектів по кожному предмету і виводить в консоль
function countBySubject(list) {
  const counts = {};
  for (let i = 0; i < list.length; i++) {
    const subject = list[i].subject;
    if (counts[subject] === undefined) {
      counts[subject] = 0;
    }
    counts[subject]++;
  }

  console.log(`Усього конспектів: ${list.length}`);
  for (const subject of Object.keys(counts)) {
    console.log(`${subjectNames[subject]}: ${counts[subject]}`);
  }
  return counts;
}

// позначає конспекти з предметів де скоро іспит
function markExamSubjects(list) {
  for (const note of list) {
    if (note.examSoon === true) {
      console.log(`[СКОРО ІСПИТ] ${subjectNames[note.subject]}: ${note.topic}`);
    } else {
      console.log(`${subjectNames[note.subject]}: ${note.topic} (іспит не скоро)`);
    }
  }
}

// скільки сторінок в день треба читати щоб встигнути до іспиту
const pagesPerDay = (pages, daysLeft) => Math.ceil(pages / daysLeft);

countBySubject(notes);
markExamSubjects(notes);

const daysLeft = 7;
for (const note of notes) {
  if (note.examSoon) {
    console.log(`«${note.topic}»: ${note.pages} с. за ${daysLeft} дн. — ${pagesPerDay(note.pages, daysLeft)} с./день`);
  }
}

// прибираємо статичну картку яка лишилась з практикуму 2
document.querySelectorAll('.card--static').forEach(card => card.remove());

const listContainer = document.querySelector('#notes-list');
const notesCount = document.querySelector('#notes-count');
const examCount = document.querySelector('#exam-count');

// створює картку одного конспекту
function createNoteCard(note) {
  const card = document.createElement('article');
  card.classList.add('card');
  card.dataset.id = note.id;
  card.dataset.subject = note.subject;
  if (note.examSoon) {
    card.classList.add('exam-soon');
  }

  const title = document.createElement('h3');
  title.textContent = note.topic;

  const details = document.createElement('p');
  details.textContent = `${subjectNames[note.subject]} · ${note.pages} с.`;

  const examLabel = document.createElement('label');
  examLabel.classList.add('exam-toggle');
  const examCheckbox = document.createElement('input');
  examCheckbox.type = 'checkbox';
  examCheckbox.classList.add('exam-checkbox');
  examCheckbox.checked = note.examSoon;
  examLabel.append(examCheckbox, 'Скоро іспит');

  card.append(title, details, examLabel);
  return card;
}

// оновлює підсумок над списком
function updateSummary(list) {
  notesCount.textContent = `Усього конспектів: ${list.length}`;

  let examTotal = 0;
  for (const note of list) {
    if (note.examSoon) {
      examTotal++;
    }
  }
  examCount.textContent = `Скоро іспит: ${examTotal}`;
}

// рендер списку: чистимо всі предмети і заново додаємо картки з масиву
function renderNotes(list) {
  listContainer.querySelectorAll('.cards').forEach(container => {
    container.innerHTML = '';
  });

  list.forEach(note => {
    const container = listContainer.querySelector(`.cards[data-subject="${note.subject}"]`);
    if (container) {
      container.append(createNoteCard(note));
    }
  });

  updateSummary(list);
}

renderNotes(notes);

const form = document.querySelector('#note-form');
const subjectSelect = document.querySelector('#subject-select');
const topicInput = document.querySelector('#topic-input');
const pagesInput = document.querySelector('#pages-input');
const examInput = document.querySelector('#exam-input');

let nextId = notes.length + 1;

// перевірка теми, мінімум 3 символи (пробіли по краях не рахуються)
function validateTopic() {
  const value = topicInput.value;
  if (value !== '' && value.trim().length < 3) {
    topicInput.setCustomValidity('Тема має містити щонайменше 3 символи');
  } else {
    topicInput.setCustomValidity('');
  }
}

// перевіряємо тему на кожне введення
topicInput.addEventListener('input', validateTopic);

// сабміт форми: додаємо конспект в масив, перемальовуємо список і чистимо форму
form.addEventListener('submit', event => {
  event.preventDefault();

  validateTopic();
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const newNote = {
    id: nextId,
    subject: subjectSelect.value,
    topic: topicInput.value.trim(),
    pages: Number(pagesInput.value),
    examSoon: examInput.checked,
  };
  nextId++;

  notes.push(newNote);
  renderNotes(notes);
  form.reset();
});

// чекбокс "скоро іспит" в картці, через делегування на весь список
listContainer.addEventListener('change', event => {
  const checkbox = event.target;
  if (!checkbox.classList.contains('exam-checkbox')) {
    return;
  }

  const card = checkbox.closest('.card');
  const note = notes.find(item => item.id === Number(card.dataset.id));
  note.examSoon = checkbox.checked;

  card.classList.toggle('exam-soon', note.examSoon);
  updateSummary(notes);
});
