// ===== 백엔드 API 연결 (초기화 및 API 함수는 dataBase.js에서 관리) =====
import {
  addTodoToDB,
  updateTodoInDB,
  toggleCompletedInDB,
  deleteTodoInDB,
  getAllTodosFromDB,
} from "./dataBase.js";

// ===== 상태 관리 =====
let todos = []; // { id, text, completed, editing, _id, deleted, dueDate, priority }
let currentFilter = "all";
let sortType = "priority"; // 정렬 타입: "priority" 또는 "date"
let currentPriority = "low"; // 기본 중요도: 하

const $input = document.getElementById("todo-input");
const $addBtn = document.getElementById("add-btn");
const $list = document.getElementById("todo-list");
const $count = document.getElementById("todo-count");
const $filterButtons = document.querySelectorAll(".filter-btn");
const $dueDateInput = document.getElementById("due-date-input");
const $dueDateDisplay = document.getElementById("due-date-display");
const $sortSelect = document.getElementById("sort-select");
const $priorityOptions = document.getElementById("priority-options");
const $priorityButtons = document.querySelectorAll(".priority-btn");
const $priorityDisplay = document.getElementById("priority-display");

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
  const priorityOrder = { high: 3, medium: 2, low: 1 };
  
  const sorted = [...filtered].sort((a, b) => {
    if (sortType === "priority") {
      // 우선순위 정렬: 1순위 우선순위, 2순위 duedate 최근순
      const aPriority = priorityOrder[a.priority || 'low'] || 1;
      const bPriority = priorityOrder[b.priority || 'low'] || 1;
      
      // 1순위: 우선순위 (high > medium > low)
      if (aPriority !== bPriority) {
        return bPriority - aPriority; // 높은 우선순위가 먼저
      }
      
      // 2순위: duedate 최근순 (날짜가 가까운 순)
      const aHasDate = a.dueDate !== null && a.dueDate !== undefined;
      const bHasDate = b.dueDate !== null && b.dueDate !== undefined;

      if (aHasDate && bHasDate) {
        // 둘 다 날짜가 있으면 가까운 날짜가 먼저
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
      // 날짜 정렬: 날짜가 있는 항목이 먼저, 같은 경우 빠른 날짜가 먼저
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
    }
  });

  sorted.forEach((todo) => {
    const li = document.createElement("li");
    li.className = "todo-item";
    
    // 우선순위에 따른 클래스 추가
    const priority = todo.priority || 'low';
    if (priority === 'high') {
      li.classList.add('priority-high');
    } else if (priority === 'medium') {
      li.classList.add('priority-medium');
    }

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
      } else if (diffDays === 1) {
        // 1일 남음
        const daysStr = "  1";
        dueDateBadge.className += " urgent urgent-1";
        dueDateBadge.innerHTML = `<span class="d-label">D</span><span class="d-separator"> - </span><span class="d-number">${daysStr}</span>`;
      } else if (diffDays === 3) {
        // 3일 남음
        const daysStr = "  3";
        dueDateBadge.className += " urgent urgent-3";
        dueDateBadge.innerHTML = `<span class="d-label">D</span><span class="d-separator"> - </span><span class="d-number">${daysStr}</span>`;
      } else if (diffDays === 7) {
        // 7일 남음
        const daysStr = "  7";
        dueDateBadge.className += " normal normal-7";
        dueDateBadge.innerHTML = `<span class="d-label">D</span><span class="d-separator"> - </span><span class="d-number">${daysStr}</span>`;
      } else if (diffDays < 3) {
        // 2일 남음 (1일, 3일 제외)
        const daysStr = diffDays > 999 ? "999" : diffDays.toString().padStart(3, " ");
        dueDateBadge.className += " urgent";
        dueDateBadge.innerHTML = `<span class="d-label">D</span><span class="d-separator"> - </span><span class="d-number">${daysStr}</span>`;
      } else {
        // 3일 이상 (3일, 7일 제외)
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

  // 완료일 및 중요도
  const dueDate = $dueDateInput.value ? $dueDateInput.value : null;
  const priority = currentPriority;

  try {
    // 백엔드에 저장하고 생성된 _id 받기
    const todoId = await addTodoToDB(trimmed, dueDate, priority);

    // 화면용 로컬 상태 업데이트 (MongoDB _id 포함)
    todos.push({
      id: Date.now(),
      _id: todoId,
      text: trimmed,
      completed: false,
      deleted: false,
      editing: false,
      dueDate: dueDate,
      priority: priority,
      createdAt: Date.now(),
    });

    $input.value = "";
    // 완료일 및 중요도 초기화
    $dueDateInput.value = "";
    $dueDateInput.style.display = "block";
    updateDueDateDisplay();
    currentPriority = "low";
    updatePriorityButtons();
    updatePriorityDisplay();
    renderTodos();
  } catch (err) {
    console.error("백엔드에 Todo 저장 실패:", err);
    // 실패해도 UI는 동작하도록 로컬에만 추가
    todos.push({
      id: Date.now(),
      _id: null,
      text: trimmed,
      completed: false,
      deleted: false,
      editing: false,
      dueDate: dueDate,
      priority: priority,
      createdAt: Date.now(),
    });
    $input.value = "";
    // 완료일 및 중요도 초기화
    $dueDateInput.value = "";
    $dueDateInput.style.display = "block";
    updateDueDateDisplay();
    currentPriority = "low";
    updatePriorityButtons();
    updatePriorityDisplay();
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

  // 백엔드에 완료 상태 반영
  if (todo._id) {
    toggleCompletedInDB(todo._id, newCompleted).catch((err) => {
      console.error("백엔드 완료 상태 업데이트 실패:", err);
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

  // 백엔드에 수정 반영
  if (todo._id) {
    updateTodoInDB(todo._id, newText).catch((err) => {
      console.error("백엔드 Todo 수정 실패:", err);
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

  // 로컬 상태에서 삭제 (백엔드는 실제 삭제)
  todos = todos.filter((t) => t.id !== id);
  renderTodos();

  // 백엔드에 삭제 요청
  if (todo._id) {
    deleteTodoInDB(todo._id).catch((err) => {
      console.error("백엔드 Todo 삭제 실패:", err);
      // 실패 시 롤백 (다시 추가)
      todos.push(todo);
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

// ===== 백엔드에서 데이터 불러오기 =====
async function loadTodosFromDB() {
  try {
    const todosFromDB = await getAllTodosFromDB();
    
    // 백엔드 데이터를 로컬 상태로 변환 (id 추가)
    todos = todosFromDB.map((todo, index) => ({
      id: Date.now() + index, // 고유 ID 생성
      _id: todo._id,
      text: todo.text,
      completed: todo.completed,
      deleted: todo.deleted || false,
      editing: false,
      dueDate: todo.dueDate || null,
      priority: todo.priority || 'low',
      createdAt: todo.createdAt || Date.now(),
    }));
    
    renderTodos();
  } catch (err) {
    console.error("백엔드에서 Todo 불러오기 실패:", err);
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

// 완료일 표시 업데이트 함수
function updateDueDateDisplay() {
  if ($dueDateInput.value) {
    const formatted = formatDate($dueDateInput.value);
    $dueDateDisplay.textContent = formatted;
    $dueDateDisplay.style.display = "inline";
    $dueDateInput.style.display = "none";
  } else {
    $dueDateDisplay.style.display = "none";
    $dueDateInput.style.display = "block";
  }
}

// 중요도 표시 업데이트 함수
function updatePriorityDisplay() {
  const priorityText = { high: "상", medium: "중", low: "하" };
  $priorityDisplay.textContent = priorityText[currentPriority] || "하";
  if (currentPriority !== "low") {
    $priorityDisplay.style.display = "inline";
    $priorityOptions.style.display = "none";
  } else {
    $priorityDisplay.style.display = "none";
    $priorityOptions.style.display = "flex";
  }
}

// 완료일 클릭 시 입력란 표시
$dueDateDisplay.addEventListener("click", () => {
  $dueDateInput.style.display = "block";
  $dueDateDisplay.style.display = "none";
  $dueDateInput.focus();
});

// 중요도 표시 클릭 시 버튼 표시
$priorityDisplay.addEventListener("click", () => {
  $priorityOptions.style.display = "flex";
  $priorityDisplay.style.display = "none";
});

// 완료일 입력 이벤트
$dueDateInput.addEventListener("change", () => {
  updateDueDateDisplay();
});

// 우선순위 버튼 업데이트 함수
function updatePriorityButtons() {
  $priorityButtons.forEach((btn) => {
    const priority = btn.getAttribute("data-priority");
    btn.classList.toggle("active", priority === currentPriority);
  });
  updatePriorityDisplay();
}

// 우선순위 버튼 클릭 이벤트
$priorityButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    currentPriority = btn.getAttribute("data-priority");
    updatePriorityButtons();
  });
});

// 정렬 선택 이벤트
$sortSelect.addEventListener("change", () => {
  sortType = $sortSelect.value;
  renderTodos();
});

// 초기화
updateDueDateDisplay();
updatePriorityDisplay();

// 페이지 로드 시 백엔드에서 데이터 불러오기
loadTodosFromDB();


