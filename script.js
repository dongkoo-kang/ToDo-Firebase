// ===== Firebase / DB 연결 (초기화 및 DB 함수는 DataBase.js에서 관리) =====
import {
  addTodoToDB,
  updateTodoInDB,
  toggleCompletedInDB,
  deleteTodoInDB,
  getAllTodosFromDB,
} from "./DataBase.js";

// ===== 상태 관리 =====
let todos = []; // { id, text, completed, editing, firebaseKey, deleted, dueDate }
let currentFilter = "all";
let sortByDate = true; // 날짜순 정렬 기본값: true

const $input = document.getElementById("todo-input");
const $addBtn = document.getElementById("add-btn");
const $list = document.getElementById("todo-list");
const $count = document.getElementById("todo-count");
const $filterButtons = document.querySelectorAll(".filter-btn");
const $dateCheckbox = document.getElementById("date-checkbox");
const $dueDateInput = document.getElementById("due-date-input");
const $sortByDateCheckbox = document.getElementById("sort-by-date-checkbox");
const $dateLabelSpan = document.querySelector(".date-checkbox-label-inline span");

// ===== 할 일 렌더링 =====
function renderTodos() {
  $list.innerHTML = "";

  const filtered = todos.filter((t) => {
    // 삭제된 항목은 표시하지 않음
    if (t.deleted) return false;
    
    if (currentFilter === "active") return !t.completed;
    if (currentFilter === "completed") return t.completed;
    return true;
  });

  // 정렬 로직
  const sorted = [...filtered].sort((a, b) => {
    if (sortByDate) {
      // 날짜순 정렬: 날짜가 지정된 항목이 먼저, 그 중에서도 빠른 날짜 순
      const aHasDate = a.dueDate !== null && a.dueDate !== undefined;
      const bHasDate = b.dueDate !== null && b.dueDate !== undefined;

      if (aHasDate && bHasDate) {
        // 둘 다 날짜가 있으면 빠른 순으로 정렬
        return new Date(a.dueDate) - new Date(b.dueDate);
      } else if (aHasDate && !bHasDate) {
        // a만 날짜가 있으면 a가 먼저
        return -1;
      } else if (!aHasDate && bHasDate) {
        // b만 날짜가 있으면 b가 먼저
        return 1;
      } else {
        // 둘 다 날짜가 없으면 생성일 순
        return (a.createdAt || 0) - (b.createdAt || 0);
      }
    } else {
      // 날짜순 정렬 해제: 날짜가 없는 항목이 먼저
      const aHasDate = a.dueDate !== null && a.dueDate !== undefined;
      const bHasDate = b.dueDate !== null && b.dueDate !== undefined;

      if (!aHasDate && bHasDate) {
        // a만 날짜가 없으면 a가 먼저
        return -1;
      } else if (aHasDate && !bHasDate) {
        // b만 날짜가 없으면 b가 먼저
        return 1;
      } else if (aHasDate && bHasDate) {
        // 둘 다 날짜가 있으면 빠른 순으로 정렬
        return new Date(a.dueDate) - new Date(b.dueDate);
      } else {
        // 둘 다 날짜가 없으면 생성일 순
        return (a.createdAt || 0) - (b.createdAt || 0);
      }
    }
  });

  sorted.forEach((todo) => {
    const li = document.createElement("li");
    li.className = "todo-item";

    // 왼쪽 영역 (체크박스 + 텍스트 또는 수정 input)
    const left = document.createElement("div");
    left.className = "todo-left";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "todo-checkbox";
    checkbox.checked = todo.completed;
    checkbox.addEventListener("change", () => toggleTodoCompleted(todo.id));

    left.appendChild(checkbox);

    if (todo.editing) {
      const editInput = document.createElement("input");
      editInput.type = "text";
      editInput.value = todo.text;
      editInput.className = "todo-edit-input";

      // 수정 완료 (Enter)
      editInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          finishEdit(todo.id, editInput.value.trim());
        } else if (e.key === "Escape") {
          cancelEdit(todo.id);
        }
      });

      // 포커스 아웃시 자동 저장
      editInput.addEventListener("blur", () =>
        finishEdit(todo.id, editInput.value.trim())
      );

      left.appendChild(editInput);

      // 렌더링 직후 포커스
      setTimeout(() => editInput.focus(), 0);
    } else {
      const span = document.createElement("span");
      span.className = "todo-text" + (todo.completed ? " completed" : "");
      span.textContent = todo.text;
      left.appendChild(span);
    }

    // D-$$ 표시 (날짜가 지정된 경우)
    let dueDateBadge = null;
    if (todo.dueDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dueDate = new Date(todo.dueDate);
      dueDate.setHours(0, 0, 0, 0);
      const diffDays = Math.floor((dueDate - today) / (1000 * 60 * 60 * 24));

      dueDateBadge = document.createElement("div");
      dueDateBadge.className = "due-date-badge";

      if (diffDays === 0) {
        // 당일
        dueDateBadge.className += " today";
        dueDateBadge.innerHTML = "Today";
      } else if (diffDays < 0) {
        // 지난 날짜
        const days = Math.abs(diffDays);
        const daysStr = days > 999 ? "999" : days.toString().padStart(3, " ");
        dueDateBadge.className += " overdue";
        dueDateBadge.innerHTML = `<span class="d-label">D</span><span class="d-separator"> - </span><span class="d-number">${daysStr}</span>`;
      } else if (diffDays < 3) {
        // 3일 미만
        const daysStr = diffDays > 999 ? "999" : diffDays.toString().padStart(3, " ");
        dueDateBadge.className += " urgent";
        dueDateBadge.innerHTML = `<span class="d-label">D</span><span class="d-separator"> - </span><span class="d-number">${daysStr}</span>`;
      } else {
        // 3일 이상
        const daysStr = diffDays > 999 ? "999" : diffDays.toString().padStart(3, " ");
        dueDateBadge.className += " normal";
        dueDateBadge.innerHTML = `<span class="d-label">D</span><span class="d-separator"> - </span><span class="d-number">${daysStr}</span>`;
      }

      // 툴팁 추가
      const formattedDate = dueDate.toLocaleDateString("ko-KR", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      dueDateBadge.title = `완료일: ${formattedDate}`;
    }

    // 오른쪽 액션 버튼 그룹
    const actions = document.createElement("div");
    actions.className = "todo-actions";

    const editBtn = document.createElement("button");
    editBtn.className = "btn-icon";
    editBtn.innerHTML = "✏️";
    editBtn.title = "수정";
    editBtn.addEventListener("click", () => startEdit(todo.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn-icon delete";
    deleteBtn.innerHTML = "🗑";
    deleteBtn.title = "삭제";
    deleteBtn.addEventListener("click", () => deleteTodo(todo.id));

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    // D-$$ 배지를 수정 버튼 왼쪽에 추가
    if (dueDateBadge) {
      actions.insertBefore(dueDateBadge, editBtn);
    }

    li.appendChild(left);
    li.appendChild(actions);

    $list.appendChild(li);
  });

  updateCount();
}

// ===== 카운트 업데이트 =====
function updateCount() {
  const activeCount = todos.filter(
    (t) => !t.completed && !t.deleted
  ).length;
  $count.textContent = `${activeCount}개 할 일`;
}

// ===== 할 일 추가 =====
async function addTodo(text) {
  const trimmed = text.trim();
  if (!trimmed) return;

  // 날짜지정 체크 여부 및 선택된 날짜
  const hasDate = $dateCheckbox.checked;
  const dueDate = hasDate && $dueDateInput.value ? $dueDateInput.value : null;

  try {
    // Firebase에 저장하고 생성된 key 받기
    const firebaseKey = await addTodoToDB(trimmed, dueDate);

    // 화면용 로컬 상태 업데이트 (Firebase key 포함)
    todos.push({
      id: Date.now(),
      firebaseKey: firebaseKey,
      text: trimmed,
      completed: false,
      deleted: false,
      editing: false,
      dueDate: dueDate,
      createdAt: Date.now(),
    });

    $input.value = "";
    // 날짜지정 초기화
    $dateCheckbox.checked = false;
    $dueDateInput.value = "";
    $dueDateInput.style.display = "none";
    updateDateLabel();
    renderTodos();
  } catch (err) {
    console.error("Firebase에 Todo 저장 실패:", err);
    // 실패해도 UI는 동작하도록 로컬에만 추가
    todos.push({
      id: Date.now(),
      firebaseKey: null,
      text: trimmed,
      completed: false,
      deleted: false,
      editing: false,
      dueDate: dueDate,
      createdAt: Date.now(),
    });
    $input.value = "";
    // 날짜지정 초기화
    $dateCheckbox.checked = false;
    $dueDateInput.value = "";
    $dueDateInput.style.display = "none";
    updateDateLabel();
    renderTodos();
  }
}

// ===== 완료 토글 =====
function toggleTodoCompleted(id) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;

  const newCompleted = !todo.completed;

  // 로컬 상태 업데이트
  todos = todos.map((t) =>
    t.id === id ? { ...t, completed: newCompleted } : t
  );
  renderTodos();

  // Firebase에 완료 상태 반영
  if (todo.firebaseKey) {
    toggleCompletedInDB(todo.firebaseKey, newCompleted).catch((err) => {
      console.error("Firebase 완료 상태 업데이트 실패:", err);
      // 실패 시 롤백
      todos = todos.map((t) =>
        t.id === id ? { ...t, completed: !newCompleted } : t
      );
      renderTodos();
    });
  }
}

// ===== 수정 시작 =====
function startEdit(id) {
  todos = todos.map((t) =>
    t.id === id ? { ...t, editing: true } : { ...t, editing: false }
  );
  renderTodos();
}

// ===== 수정 완료 =====
function finishEdit(id, newText) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;

  if (!newText) {
    // 빈 문자열이면 삭제 처리
    deleteTodo(id);
    return;
  }

  const oldText = todo.text;

  // 로컬 상태 업데이트
  todos = todos.map((t) =>
    t.id === id ? { ...t, text: newText, editing: false } : t
  );
  renderTodos();

  // Firebase에 수정 반영
  if (todo.firebaseKey) {
    updateTodoInDB(todo.firebaseKey, newText).catch((err) => {
      console.error("Firebase Todo 수정 실패:", err);
      // 실패 시 롤백
      todos = todos.map((t) =>
        t.id === id ? { ...t, text: oldText } : t
      );
      renderTodos();
    });
  }
}

// ===== 수정 취소 =====
function cancelEdit(id) {
  todos = todos.map((t) =>
    t.id === id ? { ...t, editing: false } : t
  );
  renderTodos();
}

// ===== 삭제 =====
function deleteTodo(id) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;

  // 로컬 상태에서 삭제 플래그 설정 (실제 삭제 아님)
  todos = todos.map((t) =>
    t.id === id ? { ...t, deleted: true } : t
  );
  renderTodos();

  // Firebase에 삭제 플래그 반영
  if (todo.firebaseKey) {
    deleteTodoInDB(todo.firebaseKey).catch((err) => {
      console.error("Firebase Todo 삭제 플래그 설정 실패:", err);
      // 실패 시 롤백
      todos = todos.map((t) =>
        t.id === id ? { ...t, deleted: false } : t
      );
      renderTodos();
    });
  }
}

// ===== 필터 변경 =====
function setFilter(filter) {
  currentFilter = filter;
  $filterButtons.forEach((btn) => {
    btn.classList.toggle(
      "active",
      btn.getAttribute("data-filter") === filter
    );
  });
  renderTodos();
}

// ===== 이벤트 바인딩 =====
$addBtn.addEventListener("click", () => {
  addTodo($input.value);
});

$input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    addTodo($input.value);
  }
});

$filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    setFilter(btn.getAttribute("data-filter"));
  });
});

// ===== Firebase에서 데이터 불러오기 =====
async function loadTodosFromDB() {
  try {
    const todosFromDB = await getAllTodosFromDB();
    
    // Firebase 데이터를 로컬 상태로 변환 (id 추가)
    todos = todosFromDB.map((todo, index) => ({
      id: Date.now() + index, // 고유 ID 생성
      firebaseKey: todo.firebaseKey,
      text: todo.text,
      completed: todo.completed,
      deleted: todo.deleted,
      editing: false,
      dueDate: todo.dueDate || null,
    }));
    
    renderTodos();
  } catch (err) {
    console.error("Firebase에서 Todo 불러오기 실패:", err);
    renderTodos(); // 실패해도 빈 화면 렌더링
  }
}

// 날짜 형식을 YYYY/MM/DD로 변환하는 함수
function formatDate(dateString) {
  if (!dateString) return "일정";
  const date = new Date(dateString + "T00:00:00");
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}/${month}/${day}`;
}

// 일정 라벨 텍스트 업데이트 함수
function updateDateLabel() {
  if ($dateCheckbox.checked && $dueDateInput.value) {
    $dateLabelSpan.textContent = formatDate($dueDateInput.value);
  } else {
    $dateLabelSpan.textContent = "일정";
  }
}

// 날짜지정 체크박스 토글 이벤트
$dateCheckbox.addEventListener("change", () => {
  if ($dateCheckbox.checked) {
    $dueDateInput.style.display = "block";
    // 오늘 날짜를 기본값으로 설정
    const today = new Date().toISOString().split("T")[0];
    $dueDateInput.value = today;
    $dueDateInput.min = today; // 오늘 이전 날짜 선택 불가
    updateDateLabel();
  } else {
    $dueDateInput.style.display = "none";
    $dueDateInput.value = "";
    updateDateLabel();
  }
});

// 날짜 선택 시 캘린더 숨김 및 라벨 업데이트
$dueDateInput.addEventListener("change", () => {
  if ($dueDateInput.value) {
    updateDateLabel();
    // 날짜 선택 후 약간의 딜레이 후 캘린더 숨김 (사용자가 확인할 수 있도록)
    setTimeout(() => {
      $dueDateInput.style.display = "none";
      // 체크박스는 체크 상태 유지
    }, 300);
  }
});

// 날짜순 정렬 체크박스 토글 이벤트
$sortByDateCheckbox.addEventListener("change", () => {
  sortByDate = $sortByDateCheckbox.checked;
  renderTodos();
});

// 페이지 로드 시 Firebase에서 데이터 불러오기
loadTodosFromDB();


