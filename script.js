// ---------- Simple persistent real-time todo list ----------
    // Data shape: [{ id: 't1', text: 'Buy milk', done: false }, ...]
    const STORAGE_KEY = 'realtime_todo_v1';
    const newTaskInput = document.getElementById('newTask');
    const addBtn = document.getElementById('addBtn');
    const listEl = document.getElementById('todoList');
    const countEl = document.getElementById('count');
    const clearCompletedBtn = document.getElementById('clearCompleted');
    const clearAllBtn = document.getElementById('clearAll');

    let tasks = loadTasks();

    // Render initial list
    render();

    // ---- Helpers ----
    function saveTasks(){
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
      catch(e){ console.warn('Could not save tasks', e); }
    }

    function loadTasks(){
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch(e){ return []; }
    }

    function uid(){ return 't'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }

    // ---- Create DOM item (returns li element) ----
    function createTaskElement(task){
      const li = document.createElement('li');
      li.className = 'task' + (task.done ? ' completed' : '');
      li.dataset.id = task.id;

      // left section: checkbox + text
      const left = document.createElement('div'); left.className = 'left';
      const checkbox = document.createElement('button');
      checkbox.className = 'checkbox' + (task.done ? ' checked' : '');
      checkbox.setAttribute('aria-pressed', String(task.done));
      checkbox.setAttribute('aria-label', task.done ? 'Mark as not done' : 'Mark as done');
      checkbox.title = checkbox.getAttribute('aria-label');
      checkbox.type = 'button'; // accessible

      const text = document.createElement('div'); text.className = 'text';
      text.textContent = task.text;

      left.appendChild(checkbox);
      left.appendChild(text);

      // actions (delete)
      const actions = document.createElement('div'); actions.className = 'actions';
      const delBtn = document.createElement('button');
      delBtn.className = 'icon';
      delBtn.innerHTML = '🗑️';
      delBtn.title = 'Delete task';
      delBtn.setAttribute('aria-label', 'Delete task');

      actions.appendChild(delBtn);

      li.appendChild(left);
      li.appendChild(actions);

      return li;
    }

    // ---- Render whole list ----
    function render(){
      // Clear
      listEl.innerHTML = '';

      // Render each task (preserve order)
      tasks.forEach(task => {
        const li = createTaskElement(task);
        listEl.appendChild(li);
      });

      updateCount();
      saveTasks();
    }

    function updateCount(){
      const total = tasks.length, remaining = tasks.filter(t => !t.done).length;
      countEl.textContent = total === 0 ? 'No tasks' : `${remaining} remaining • ${total} total`;
    }

    // ---- Add task ----
    function addTask(text){
      const trimmed = text.trim();
      if(!trimmed) return;
      const task = { id: uid(), text: trimmed, done: false };
      tasks.unshift(task); // newest on top
      const el = createTaskElement(task);
      // Insert at top visually and animate
      listEl.insertBefore(el, listEl.firstChild);
      esureVisible(el);
      saveTasks();
      updateCount();
    }

    function esureVisible(el){
      // small pop animation
      el.style.transform = 'scale(.98)';
      el.style.opacity = '0.6';
      requestAnimationFrame(() => {
        el.style.transition = 'transform .18s ease, opacity .18s ease';
        el.style.transform = '';
        el.style.opacity = '';
        // remove explicit transition after finished
        setTimeout(()=>{ el.style.transition = ''; }, 220);
      });
    }

    // ---- Remove task with nice transition ----
    function removeTask(id){
      const idx = tasks.findIndex(t => t.id === id);
      if(idx === -1) return;
      tasks.splice(idx,1);

      // animate removal of element
      const el = listEl.querySelector(l`i[data-id="${id}"]`);
      if(el){
        el.classList.add('removing');
        // wait for transition then remove from DOM and save
        setTimeout(()=>{
          el.remove();
          saveTasks();
          updateCount();
        }, 200);
      } else {
        saveTasks();
        updateCount();
      }
    }

    // ---- Toggle done ----
    function toggleDone(id){
      const t = tasks.find(x => x.id === id);
      if(!t) return;
      t.done = !t.done;
      // update DOM instantly
      const el = listEl.querySelector(`li[data-id="${id}"]`);
      if(el){
        const checkbox = el.querySelector('.checkbox');
        el.classList.toggle('completed', t.done);
        checkbox.classList.toggle('checked', t.done);
        checkbox.setAttribute('aria-pressed', String(t.done));
        checkbox.title = t.done ? 'Mark as not done' : 'Mark as done';
      }
      saveTasks();
      updateCount();
    }

    // ---- Event listeners ----

    // Add via button
    addBtn.addEventListener('click', ()=> {
      addTask(newTaskInput.value);
      newTaskInput.value = '';
      newTaskInput.focus();
    });

    // Add via Enter
    newTaskInput.addEventListener('keydown', (e) => {
      if(e.key === 'Enter') {
        e.preventDefault();
        addBtn.click();
      }
    });

    // Event delegation for checkbox toggle and delete
    listEl.addEventListener('click', (e) => {
      const li = e.target.closest('li.task');
      if(!li) return;

      const id = li.dataset.id;

      // If clicked checkbox or inside it
      if(e.target.closest('.checkbox')){
        toggleDone(id);
        return;
      }

      // If clicked delete button
      if(e.target.closest('.icon')){
        removeTask(id);
        return;
      }
    });

    // Keyboard accessibility for list (Space toggles when focused)
    listEl.addEventListener('keydown', (e) => {
      const li = e.target.closest('li.task');
      if(!li) return;
      if(e.key === ' ' || e.key === 'Spacebar' || e.key === 'Enter'){
        e.preventDefault();
        toggleDone(li.dataset.id);
      }
    });

    // Clear completed
    clearCompletedBtn.addEventListener('click', () => {
      const completed = tasks.filter(t => t.done).map(t => t.id);
      if(completed.length === 0) return;
      // remove from tasks array
      tasks = tasks.filter(t => !t.done);
      // animate removal in DOM
      completed.forEach(id => {
        const el = listEl.querySelector(`li[data-id="${id}"]`);
        if(el){ el.classList.add('removing'); setTimeout(()=>el.remove(),200); }
      });
      saveTasks(); updateCount();
    });

    // Clear all
    clearAllBtn.addEventListener('click', () => {
      if(!confirm('Clear all tasks?')) return;
      tasks = [];
      // fast fade out
      Array.from(listEl.children).forEach(el => { el.classList.add('removing'); });
      setTimeout(()=>{ listEl.innerHTML = ''; saveTasks(); updateCount(); }, 200);
    });

    // For demonstration: seed sample tasks when empty (optional)
    if(tasks.length === 0){
      /* Uncomment to pre-seed
      addTask('Welcome — try adding or removing a task');
      addTask('Click the trash to delete instantly');
      addTask('Toggle complete by clicking the square');
      */
    }

    // Expose for debugging (optional)
    window.__todo = { get tasks(){ return tasks }, addTask, removeTask, toggleDone };

  
    