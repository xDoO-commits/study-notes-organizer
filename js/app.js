console.log('app.js підключено');

const API_URL = 'https://jsonplaceholder.typicode.com/posts?userId=2';

const subjectNames = {
  math: 'Вища математика',
  web: 'Веб-застосування',
  databases: 'Бази даних',
  physics: 'Фізика',
  english: 'Англійська мова',
  api: 'З сервера',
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

// практикум 10: список конспектів переписали на vue 3 (підключений через cdn)
// беремо vue а не react, бо шаблон можна писати прямо в index.html
// і не треба babel для jsx
//
// createNoteCard, updateSummary і renderNotes з практикумів 7-8 прибрали,
// тепер картки малює компонент NoteSummary через v-for,
// а лічильники рахуються через computed.
// делегування change для чекбокса "скоро іспит" теж прибрали,
// замість нього подія toggle-exam з компонента

// картка конспекту, всі дані приходять через props
const NoteSummary = {
  props: {
    id: { type: Number, required: true },
    subject: { type: String, required: true },
    topic: { type: String, required: true },
    pages: Number,
    text: String,
    examSoon: Boolean,
    learned: Boolean,
  },
  emits: ['toggle-learned', 'toggle-exam'],
  template: `
    <article class="card" :class="{ 'exam-soon': examSoon, 'is-learned': learned }">
      <h3>{{ topic }}</h3>
      <p>{{ pages ? subject + ' · ' + pages + ' с.' : subject }}</p>
      <p v-if="text" class="card-text">{{ text }}</p>
      <div class="card-actions">
        <label class="exam-toggle">
          <input type="checkbox" class="exam-checkbox" :checked="examSoon"
                 @change="$emit('toggle-exam', id)">
          Скоро іспит
        </label>
        <button type="button" class="learned-btn" :aria-pressed="learned"
                @click="$emit('toggle-learned', id)">
          {{ learned ? '✓ Вивчено' : 'Позначити вивченим' }}
        </button>
      </div>
    </article>`,
};

const app = Vue.createApp({
  components: { NoteSummary },
  data() {
    return {
      notes: notes.map(note => ({ ...note, learned: false })),
      subjectNames,
      loading: false,
      status: '',
      statusIsError: false,
    };
  },
  computed: {
    // всі предмети крім api, секція з сервера рендериться окремо
    localSubjects() {
      const { api, ...local } = this.subjectNames;
      return local;
    },
    examTotal() {
      return this.notes.filter(note => note.examSoon).length;
    },
    learnedTotal() {
      return this.notes.filter(note => note.learned).length;
    },
  },
  methods: {
    notesOf(subject) {
      return this.notes.filter(note => note.subject === subject);
    },
    // клік по кнопці в картці - міняємо вивчено / не вивчено
    toggleLearned(id) {
      const note = this.notes.find(item => item.id === id);
      note.learned = !note.learned; // вручну перемальовувати не треба, vue сам оновить картку
    },
    toggleExam(id) {
      const note = this.notes.find(item => item.id === id);
      note.examSoon = !note.examSoon;
    },
    showStatus(message, isError) {
      this.status = message;
      this.statusIsError = isError;
    },
    // завантаження конспектів з JSONPlaceholder: https://jsonplaceholder.typicode.com/posts?userId=2
    async loadData() {
      this.loading = true;
      this.showStatus('Завантаження конспектів…', false);
      try {
        const response = await fetch(API_URL);
        if (!response.ok) {
          const error = new Error(`Сервер відповів кодом ${response.status}`);
          error.status = response.status;
          throw error;
        }

        const data = await response.json();
        console.log('Отримано з API:', data);

        const apiNotes = data.map(postToNote);
        this.notes = [...this.notes.filter(note => note.subject !== 'api'), ...apiNotes];

        if (apiNotes.length === 0) {
          this.showStatus('Сервер не повернув жодного конспекту', false);
        } else {
          this.showStatus(`Завантажено конспектів: ${apiNotes.length}`, false);
        }
      } catch (error) {
        if (error.status) {
          this.showStatus(`Не вдалося завантажити конспекти (код ${error.status}). Спробуйте пізніше.`, true);
        } else {
          this.showStatus('Конспекти тимчасово недоступні. Перевірте з\'єднання і натисніть «Оновити».', true);
        }
        console.error('Помилка завантаження конспектів:', error);
      } finally {
        this.loading = false;
      }
    },
  },
  mounted() {
    this.loadData();
  },
});

function postToNote(post) {
  return {
    id: 1000 + post.id,
    subject: 'api',
    topic: post.title,
    text: post.body,
    examSoon: false,
    learned: false,
  };
}

const vm = app.mount('#app');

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

// сабміт форми: додаємо конспект в vm.notes, список сам оновиться
form.addEventListener('submit', event => {
  event.preventDefault();

  validateTopic();
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  vm.notes.push({
    id: nextId,
    subject: subjectSelect.value,
    topic: topicInput.value.trim(),
    pages: Number(pagesInput.value),
    examSoon: examInput.checked,
    learned: false,
  });
  nextId++;
  form.reset();
});
