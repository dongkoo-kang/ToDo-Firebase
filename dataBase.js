// Firebase 관련 초기화 및 공용 객체 정의
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-analytics.js";
import {
  getDatabase,
  ref,
  push,
  update,
  get,
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-database.js";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBEkF0jqBNlBu5QoLBphG1OzkIT8EdpN5U",
  authDomain: "dongkoo-todo-backend.firebaseapp.com",
  projectId: "dongkoo-todo-backend",
  storageBucket: "dongkoo-todo-backend.firebasestorage.app",
  messagingSenderId: "955024471012",
  appId: "1:955024471012:web:aeae77367b52cda352cdf1",
  measurementId: "G-GK5395E2EK",
  databaseURL: "https://dongkoo-todo-backend-default-rtdb.firebaseio.com/",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Realtime Database 초기화
const db = getDatabase(app);
const todosRef = ref(db, "todos");

// Todo 한 개를 DB에 저장하고 생성된 key 반환
async function addTodoToDB(text, dueDate = null) {
  const newTodo = {
    text,
    completed: false,
    deleted: false,
    createdAt: Date.now(),
  };

  // 날짜가 지정된 경우에만 추가
  if (dueDate) {
    newTodo.dueDate = dueDate;
  }

  const result = await push(todosRef, newTodo);
  return result.key; // 생성된 Firebase key 반환
}

// Todo 수정 (텍스트 변경)
async function updateTodoInDB(firebaseKey, newText) {
  const todoRef = ref(db, `todos/${firebaseKey}`);
  await update(todoRef, {
    text: newText,
    updatedAt: Date.now(),
  });
}

// Todo 완료 상태 토글
async function toggleCompletedInDB(firebaseKey, completed) {
  const todoRef = ref(db, `todos/${firebaseKey}`);
  await update(todoRef, {
    completed: completed,
    updatedAt: Date.now(),
  });
}

// Todo 삭제 플래그 설정 (실제 삭제 아님)
async function deleteTodoInDB(firebaseKey) {
  const todoRef = ref(db, `todos/${firebaseKey}`);
  await update(todoRef, {
    deleted: true,
    deletedAt: Date.now(),
  });
}

// 모든 Todo 불러오기
async function getAllTodosFromDB() {
  const snapshot = await get(todosRef);
  if (!snapshot.exists()) {
    return [];
  }

  const todosData = snapshot.val();
  const todosArray = [];

  // Firebase의 key-value 구조를 배열로 변환
  for (const [firebaseKey, todoData] of Object.entries(todosData)) {
    todosArray.push({
      firebaseKey: firebaseKey,
      text: todoData.text || "",
      completed: todoData.completed || false,
      deleted: todoData.deleted || false,
      createdAt: todoData.createdAt || Date.now(),
      dueDate: todoData.dueDate || null,
    });
  }

  // createdAt 기준으로 정렬 (오래된 것부터)
  todosArray.sort((a, b) => a.createdAt - b.createdAt);

  return todosArray;
}

// 다른 파일(script.js 등)에서 사용할 수 있도록 export
export {
  app,
  analytics,
  addTodoToDB,
  updateTodoInDB,
  toggleCompletedInDB,
  deleteTodoInDB,
  getAllTodosFromDB,
};
