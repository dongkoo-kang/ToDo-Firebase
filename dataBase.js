// 백엔드 API 호출 함수들
const API_BASE_URL = 'http://localhost:5000/api/todos';

// Todo 한 개를 백엔드에 저장하고 생성된 데이터 반환
async function addTodoToDB(text, dueDate = null, priority = 'low') {
  try {
    const todoData = {
      title: text,
      priority: priority || 'low',
      dueDate: dueDate || null
    };

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(todoData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '할일 추가에 실패했습니다.');
    }

    const result = await response.json();
    return result.data._id; // 생성된 MongoDB _id 반환
  } catch (error) {
    console.error('백엔드 Todo 추가 오류:', error);
    throw error;
  }
}

// Todo 수정 (텍스트 변경)
async function updateTodoInDB(todoId, newText) {
  try {
    const response = await fetch(`${API_BASE_URL}/${todoId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: newText,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '할일 수정에 실패했습니다.');
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('백엔드 Todo 수정 오류:', error);
    throw error;
  }
}

// Todo 완료 상태 토글
async function toggleCompletedInDB(todoId, completed) {
  try {
    // 백엔드의 toggle 엔드포인트 사용
    const response = await fetch(`${API_BASE_URL}/${todoId}/toggle`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '할일 상태 변경에 실패했습니다.');
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('백엔드 Todo 완료 상태 변경 오류:', error);
    throw error;
  }
}

// Todo 삭제
async function deleteTodoInDB(todoId) {
  try {
    const response = await fetch(`${API_BASE_URL}/${todoId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '할일 삭제에 실패했습니다.');
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('백엔드 Todo 삭제 오류:', error);
    throw error;
  }
}

// 모든 Todo 불러오기
async function getAllTodosFromDB() {
  try {
    const response = await fetch(API_BASE_URL, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '할일 목록을 불러오는데 실패했습니다.');
    }

    const result = await response.json();
    
    // 백엔드 데이터를 프론트엔드 형식으로 변환
    const todosArray = result.data.map((todo) => {
      // dueDate를 YYYY-MM-DD 형식으로 변환 (ISO 문자열인 경우)
      let dueDate = null;
      if (todo.dueDate) {
        const date = new Date(todo.dueDate);
        if (!isNaN(date.getTime())) {
          // YYYY-MM-DD 형식으로 변환
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          dueDate = `${year}-${month}-${day}`;
        }
      }
      
      return {
        _id: todo._id,
        text: todo.title,
        completed: todo.completed || false,
        deleted: false, // 백엔드는 실제 삭제하므로 항상 false
        createdAt: todo.createdAt ? new Date(todo.createdAt).getTime() : Date.now(),
        dueDate: dueDate,
        priority: todo.priority || 'low',
      };
    });

    // createdAt 기준으로 정렬 (오래된 것부터)
    todosArray.sort((a, b) => a.createdAt - b.createdAt);

    return todosArray;
  } catch (error) {
    console.error('백엔드 데이터 불러오기 오류:', error);
    return [];
  }
}

// 다른 파일(script.js 등)에서 사용할 수 있도록 export
export {
  addTodoToDB,
  updateTodoInDB,
  toggleCompletedInDB,
  deleteTodoInDB,
  getAllTodosFromDB,
};
