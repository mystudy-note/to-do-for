
// ToDo・日記・リマインダー機能
// データはブラウザ内のlocalStorageに保存します。

const STORAGE_KEY = 'class-todo-items-v1';
const DIARY_STORAGE_KEY = 'class-diary-entries-v1';

// ToDoの要素
const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const subjectInput = document.getElementById('todo-subject');
const deadlineInput = document.getElementById('todo-deadline');
const list = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');
const reminderNote = document.querySelector('.reminder-note');

// 日記の要素
const diaryForm = document.getElementById('diary-form');
const diaryDate = document.getElementById('diary-date');
const diaryTitle = document.getElementById('diary-title');
const diaryContent = document.getElementById('diary-content');
const diaryList = document.getElementById('diary-list');
const diaryEmptyMessage = document.getElementById(
  'diary-empty-message'
);

// データの読み込み
let todos = loadTodos();
let diaries = loadDiaries();

// 今日の日付を設定
diaryDate.value = formatDate(new Date());

// 初期表示
render();
renderDiaries();
checkReminders();


// ===================================
// ToDo機能
// ===================================

// ToDoの追加
form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const text = input.value.trim();
  const subject = subjectInput.value;
  const deadline = deadlineInput.value;

  if (!text) return;

  // 通知の許可を確認
  if (deadline && 'Notification' in window) {
    if (Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        reminderNote.textContent =
          '通知の許可を取得できませんでした。';
      }
    }

    if (Notification.permission === 'denied') {
      reminderNote.textContent =
        '通知が許可されていないため、通知は届きません。';
    }
  }

  // ToDoを登録
  todos.push({
    id: crypto.randomUUID(),
    text: text,
    subject: subject,
    deadline: deadline,
    completed: false,
    reminderSent: false
  });

  input.value = '';
  deadlineInput.value = '';

  saveAndRender();
  checkReminders();

  input.focus();
});


// ToDoデータの読み込み
function loadTodos() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '[]'
    );

    if (!Array.isArray(stored)) return [];

    return stored.map(todo => ({
      ...todo,
      subject: todo.subject || 'その他',
      deadline: todo.deadline || '',
      reminderSent: Boolean(todo.reminderSent)
    }));

  } catch {
    return [];
  }
}


// ToDoの保存
function saveAndRender() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(todos)
  );

  render();
}


// ToDo一覧の表示
function render() {
  list.replaceChildren();

  for (const todo of todos) {
    const item = document.createElement('li');

    item.className =
      'todo-item' + (todo.completed ? ' completed' : '');

    // 完了チェック
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = Boolean(todo.completed);

    check.setAttribute(
      'aria-label',
      todo.text + 'を完了にする'
    );

    check.addEventListener('change', () => {
      todo.completed = check.checked;
      saveAndRender();
    });

    // 内容
    const content = document.createElement('div');
    content.className = 'todo-content';

    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    const info = document.createElement('span');
    info.className = 'todo-info';

    let infoText = `教科：${todo.subject}`;

    if (todo.deadline) {
      infoText += ` ｜ 締め切り：${todo.deadline}`;
    } else {
      infoText += ' ｜ 締め切り未設定';
    }

    info.textContent = infoText;

    content.append(text, info);

    // 削除ボタン
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';

    deleteButton.addEventListener('click', () => {
      todos = todos.filter(
        item => item.id !== todo.id
      );

      saveAndRender();
    });

    item.append(check, content, deleteButton);
    list.append(item);
  }

  emptyMessage.hidden = todos.length > 0;
}


// ===================================
// リマインダー通知機能
// ===================================

// 日付をYYYY-MM-DD形式にする
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}


// 締め切り日の3日前を取得
function getReminderDate(deadline) {
  const [year, month, day] = deadline.split('-').map(Number);

  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() - 3);

  return formatDate(date);
}


// 通知の確認
function checkReminders() {
  if (!('Notification' in window)) return;

  if (Notification.permission !== 'granted') return;

  const today = formatDate(new Date());
  let changed = false;

  todos.forEach(todo => {
    if (
      todo.completed ||
      !todo.deadline ||
      todo.reminderSent
    ) {
      return;
    }

    const reminderDate = getReminderDate(todo.deadline);

    if (today === reminderDate) {
      try {
        const notification = new Notification(
          'ToDoの締め切りが近づいています！',
          {
            body:
              `${todo.text}\n` +
              `教科：${todo.subject}\n` +
              `締め切り：${todo.deadline}`,
            icon: 'image/notebook.svg'
          }
        );

        notification.onclick = () => {
          window.focus();
          notification.close();
        };

        todo.reminderSent = true;
        changed = true;

      } catch (error) {
        console.error(
          '通知を表示できませんでした:',
          error
        );
      }
    }
  });

  if (changed) {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(todos)
    );
  }
}


// ===================================
// 日記機能
// ===================================

// 日記データの読み込み
function loadDiaries() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(DIARY_STORAGE_KEY) || '[]'
    );

    return Array.isArray(stored) ? stored : [];

  } catch {
    return [];
  }
}


// 日記の保存
function saveDiaries() {
  localStorage.setItem(
    DIARY_STORAGE_KEY,
    JSON.stringify(diaries)
  );

  renderDiaries();
}


// 日記の追加
diaryForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const date = diaryDate.value;
  const title = diaryTitle.value.trim();
  const content = diaryContent.value.trim();

  if (!date || !title || !content) return;

  const newDiary = {
    id: crypto.randomUUID(),
    date: date,
    title: title,
    content: content
  };

  diaries.push(newDiary);

  saveDiaries();

  // 保存後に入力欄をリセット
  diaryTitle.value = '';
  diaryContent.value = '';
  diaryDate.value = formatDate(new Date());
});


// 日記一覧の表示
function renderDiaries() {
  diaryList.replaceChildren();

  // 新しい日付の日記を先に表示
  const sortedDiaries = [...diaries].sort((a, b) => {
    return b.date.localeCompare(a.date);
  });

  for (const diary of sortedDiaries) {
    const card = document.createElement('article');
    card.className = 'diary-card';

    // 日付と削除ボタン
    const header = document.createElement('div');
    header.className = 'diary-card-header';

    const date = document.createElement('span');
    date.className = 'diary-date';
    date.textContent = diary.date;

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';

    deleteButton.addEventListener('click', () => {
      diaries = diaries.filter(
        item => item.id !== diary.id
      );

      saveDiaries();
    });

    header.append(date, deleteButton);

    // タイトル
    const title = document.createElement('h4');
    title.className = 'diary-title';
    title.textContent = diary.title;

    // 本文
    const content = document.createElement('p');
    content.className = 'diary-content';
    content.textContent = diary.content;

    card.append(header, title, content);
    diaryList.append(card);
  }

  diaryEmptyMessage.hidden = diaries.length > 0;
}


// ===================================
// リマインダーの定期確認
// ===================================

// 1分ごとに通知を確認
setInterval(checkReminders, 60 * 1000);
