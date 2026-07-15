import { catalog } from './catalog.js';
import { initWishlistsStore, getWishlists, saveWishlists } from './store.js';

// Initialize the store on load
initWishlistsStore();

// DOM Elements
const catalogGrid = document.getElementById('catalog-grid');
const wishlistContainer = document.getElementById('wishlist-container');
const createWishlistForm = document.getElementById('create-wishlist-form');
const newWishlistNameInput = document.getElementById('new-wishlist-name');

// Merge DOM Elements
const mergeSourceSelect = document.getElementById('merge-source-select');
const mergeTargetSelect = document.getElementById('merge-target-select');
const mergeNewNameInput = document.getElementById('merge-new-name-input');
const confirmMergeBtn = document.getElementById('confirm-merge-btn');

/**
 * Renders the product catalog grid.
 * Each card includes a quantity selector and shows which wishlists already contain this product.
 */
function renderCatalog() {
  const wishlists = getWishlists();
  catalogGrid.innerHTML = '';

  catalog.forEach(product => {
    const card = document.createElement('div');
    card.className = 'product-card';

    // 1. Product image
    const img = document.createElement('img');
    img.src = product.imageUrl;
    img.alt = product.name;
    img.className = 'product-image';
    card.appendChild(img);

    // 2. Category badge
    const category = document.createElement('div');
    category.className = 'product-category';
    category.textContent = product.category;
    card.appendChild(category);

    // 3. Product title
    const title = document.createElement('h3');
    title.className = 'product-title';
    title.textContent = product.name;
    card.appendChild(title);

    // 4. Price
    const price = document.createElement('div');
    price.className = 'product-price';
    price.textContent = `$${product.price.toFixed(2)}`;
    card.appendChild(price);

    // 5. Stock badge
    const stock = document.createElement('div');
    if (product.inStock) {
      stock.className = 'in-stock-badge';
      stock.textContent = '● In Stock';
    } else {
      stock.className = 'out-of-stock';
      stock.textContent = '○ Out of Stock';
    }
    card.appendChild(stock);

    // 6. Show which wishlists already contain this product
    const containingLists = wishlists.filter(list =>
      list.items.some(item => item.productId === product.id)
    );
    if (containingLists.length > 0) {
      const badge = document.createElement('div');
      badge.className = 'product-in-lists-badge';
      badge.textContent = `♥ In ${containingLists.length} wishlist${containingLists.length > 1 ? 's' : ''}`;
      card.appendChild(badge);
    }

    // 7. Actions container
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'wishlist-actions';

    // Wishlist select dropdown
    const selectEl = document.createElement('select');
    selectEl.className = 'wishlist-select';
    if (!product.inStock) selectEl.disabled = true;

    const defaultOpt = document.createElement('option');
    defaultOpt.value = '';
    defaultOpt.textContent = 'Select Wishlist...';
    selectEl.appendChild(defaultOpt);

    wishlists.forEach(list => {
      const opt = document.createElement('option');
      opt.value = list.id;
      // Mark wishlists that already have this product
      const alreadyIn = list.items.some(item => item.productId === product.id);
      opt.textContent = alreadyIn ? `${list.name} (already added)` : list.name;
      if (alreadyIn) opt.disabled = true;
      selectEl.appendChild(opt);
    });
    actionsDiv.appendChild(selectEl);

    // Quantity row: label + number input
    const qtyRow = document.createElement('div');
    qtyRow.className = 'qty-row';

    const qtyLabel = document.createElement('label');
    qtyLabel.textContent = 'Qty:';
    qtyLabel.className = 'qty-label';
    qtyRow.appendChild(qtyLabel);

    const qtyInput = document.createElement('input');
    qtyInput.type = 'number';
    qtyInput.className = 'qty-input';
    qtyInput.min = '1';
    qtyInput.max = '99';
    qtyInput.value = '1';
    if (!product.inStock) qtyInput.disabled = true;
    qtyRow.appendChild(qtyInput);

    actionsDiv.appendChild(qtyRow);

    // Add to Wishlist button
    const addBtn = document.createElement('button');
    addBtn.className = 'btn add-to-wishlist-btn';
    addBtn.textContent = 'Add to Wishlist';
    addBtn.setAttribute('data-product-id', product.id);
    if (!product.inStock) addBtn.disabled = true;
    actionsDiv.appendChild(addBtn);

    card.appendChild(actionsDiv);
    catalogGrid.appendChild(card);
  });
}

/**
 * Renders the active wishlists in the dashboard.
 * Shows quantity per item and allows inline quantity editing.
 */
function renderWishlists() {
  const wishlists = getWishlists();
  wishlistContainer.innerHTML = '';

  if (wishlists.length === 0) {
    const emptyMsg = document.createElement('p');
    emptyMsg.className = 'wishlist-empty-msg';
    emptyMsg.textContent = 'No wishlists created yet. Create one above!';
    wishlistContainer.appendChild(emptyMsg);
    return;
  }

  // Detect shared products across wishlists for visual highlighting
  const productListCount = new Map(); // productId -> count of lists containing it
  wishlists.forEach(list => {
    list.items.forEach(item => {
      productListCount.set(item.productId, (productListCount.get(item.productId) || 0) + 1);
    });
  });

  wishlists.forEach(list => {
    const card = document.createElement('div');
    card.className = 'wishlist-card';

    // 1. Header
    const headerDiv = document.createElement('div');
    headerDiv.className = 'wishlist-header';

    const titleContainer = document.createElement('div');
    titleContainer.style.maxWidth = 'calc(100% - 80px)';
    titleContainer.style.overflow = 'hidden';

    const nameHeading = document.createElement('h4');
    nameHeading.className = 'wishlist-name';
    nameHeading.textContent = list.name;
    titleContainer.appendChild(nameHeading);

    // Calculate total value (price × quantity)
    let totalValue = 0;
    let totalQty = 0;
    list.items.forEach(item => {
      const product = catalog.find(p => p.id === item.productId);
      const qty = item.quantity || 1;
      if (product) totalValue += product.price * qty;
      totalQty += qty;
    });

    const summaryText = document.createElement('small');
    summaryText.className = 'wishlist-summary';
    summaryText.textContent = `Total: $${totalValue.toFixed(2)} · ${list.items.length} product${list.items.length !== 1 ? 's' : ''} · ${totalQty} unit${totalQty !== 1 ? 's' : ''}`;
    titleContainer.appendChild(summaryText);
    headerDiv.appendChild(titleContainer);

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn btn-danger delete-wishlist-btn';
    deleteBtn.textContent = 'Delete';
    deleteBtn.setAttribute('data-list-id', list.id);
    headerDiv.appendChild(deleteBtn);

    card.appendChild(headerDiv);

    // 2. Items container
    const itemsContainer = document.createElement('div');
    itemsContainer.className = 'wishlist-items';

    if (list.items.length === 0) {
      const emptyMsg = document.createElement('p');
      emptyMsg.className = 'wishlist-empty-msg';
      emptyMsg.textContent = 'This list is empty.';
      itemsContainer.appendChild(emptyMsg);
    } else {
      list.items.forEach(item => {
        const product = catalog.find(p => p.id === item.productId);
        if (product) {
          const qty = item.quantity || 1;
          const isShared = (productListCount.get(item.productId) || 0) > 1;

          const itemDiv = document.createElement('div');
          itemDiv.className = 'wishlist-item' + (isShared ? ' wishlist-item-shared' : '');

          const detailsDiv = document.createElement('div');
          detailsDiv.className = 'wishlist-item-details';

          // Product title + shared badge
          const titleRow = document.createElement('div');
          titleRow.style.display = 'flex';
          titleRow.style.alignItems = 'center';
          titleRow.style.gap = '0.4rem';
          titleRow.style.flexWrap = 'wrap';

          const itemTitle = document.createElement('strong');
          itemTitle.textContent = product.name;
          titleRow.appendChild(itemTitle);

          if (isShared) {
            const sharedBadge = document.createElement('span');
            sharedBadge.className = 'shared-badge';
            sharedBadge.textContent = '♦ Shared';
            titleRow.appendChild(sharedBadge);
          }

          detailsDiv.appendChild(titleRow);

          // Price × quantity line
          const priceQtyLine = document.createElement('div');
          priceQtyLine.className = 'item-price-qty';
          priceQtyLine.textContent = `$${product.price.toFixed(2)} × ${qty} = $${(product.price * qty).toFixed(2)}`;
          detailsDiv.appendChild(priceQtyLine);

          // Inline quantity editor
          const qtyEditRow = document.createElement('div');
          qtyEditRow.className = 'qty-edit-row';

          const qtyEditLabel = document.createElement('span');
          qtyEditLabel.className = 'qty-label';
          qtyEditLabel.textContent = 'Qty:';
          qtyEditRow.appendChild(qtyEditLabel);

          const qtyEditInput = document.createElement('input');
          qtyEditInput.type = 'number';
          qtyEditInput.className = 'qty-edit-input';
          qtyEditInput.min = '1';
          qtyEditInput.max = '99';
          qtyEditInput.value = String(qty);
          qtyEditInput.setAttribute('data-list-id', list.id);
          qtyEditInput.setAttribute('data-product-id', product.id);
          qtyEditRow.appendChild(qtyEditInput);

          detailsDiv.appendChild(qtyEditRow);

          // Notes display
          const notesDisplay = document.createElement('div');
          notesDisplay.className = 'wishlist-item-notes';
          notesDisplay.textContent = `Notes: ${item.notes || 'None'}`;
          detailsDiv.appendChild(notesDisplay);

          // Notes input
          const notesInput = document.createElement('input');
          notesInput.type = 'text';
          notesInput.className = 'notes-input';
          notesInput.value = item.notes || '';
          notesInput.placeholder = 'Update notes...';
          notesInput.setAttribute('data-list-id', list.id);
          notesInput.setAttribute('data-product-id', product.id);
          detailsDiv.appendChild(notesInput);

          itemDiv.appendChild(detailsDiv);

          // Remove button
          const removeBtn = document.createElement('button');
          removeBtn.className = 'btn btn-danger remove-item-btn';
          removeBtn.textContent = 'Remove';
          removeBtn.setAttribute('data-list-id', list.id);
          removeBtn.setAttribute('data-product-id', product.id);
          removeBtn.style.padding = '0.3rem 0.6rem';
          removeBtn.style.fontSize = '0.78rem';
          itemDiv.appendChild(removeBtn);

          itemsContainer.appendChild(itemDiv);
        }
      });
    }

    card.appendChild(itemsContainer);
    wishlistContainer.appendChild(card);
  });
}

/**
 * Populates the merge dropdown selectors safely.
 */
function populateMergeDropdowns() {
  const wishlists = getWishlists();

  const currentSourceVal = mergeSourceSelect.value;
  const currentTargetVal = mergeTargetSelect.value;

  mergeSourceSelect.innerHTML = '';
  mergeTargetSelect.innerHTML = '';

  const defaultSourceOpt = document.createElement('option');
  defaultSourceOpt.value = '';
  defaultSourceOpt.textContent = 'Select Source List (A)...';
  mergeSourceSelect.appendChild(defaultSourceOpt);

  const defaultTargetOpt = document.createElement('option');
  defaultTargetOpt.value = '';
  defaultTargetOpt.textContent = 'Select Target List (B)...';
  mergeTargetSelect.appendChild(defaultTargetOpt);

  wishlists.forEach(list => {
    const sourceOpt = document.createElement('option');
    sourceOpt.value = list.id;
    sourceOpt.textContent = list.name;
    if (list.id === currentSourceVal) sourceOpt.selected = true;
    mergeSourceSelect.appendChild(sourceOpt);

    const targetOpt = document.createElement('option');
    targetOpt.value = list.id;
    targetOpt.textContent = list.name;
    if (list.id === currentTargetVal) targetOpt.selected = true;

    if (list.id === mergeSourceSelect.value && mergeSourceSelect.value !== '') {
      targetOpt.disabled = true;
    }
    mergeTargetSelect.appendChild(targetOpt);
  });
}

/**
 * Core merge engine.
 * Deduplication: Map-based. On collision: earliest timestamp, concatenated notes, SUMMED quantities.
 */
export function executeMerge(sourceId, targetId, customName = '') {
  // 1. Self-Merge Prevention
  if (sourceId === targetId) {
    alert("Self-Merge Prevention: Source and Target wishlists cannot be the same list.");
    return false;
  }

  const wishlists = getWishlists();
  const sourceIndex = wishlists.findIndex(list => list.id === sourceId);
  const targetIndex = wishlists.findIndex(list => list.id === targetId);

  if (sourceIndex === -1 || targetIndex === -1) {
    alert("Error: One or both of the selected wishlists could not be found.");
    return false;
  }

  const sourceList = wishlists[sourceIndex];
  const targetList = wishlists[targetIndex];

  // 2. Empty List Handling
  if (sourceList.items.length === 0) {
    alert(`Abort: The Source wishlist "${sourceList.name}" has 0 items. There is nothing to merge.`);
    return false;
  }

  // 3. Strict Deduplication using Map
  const itemsMap = new Map();

  // Populate Map with Target List B items first
  targetList.items.forEach(item => {
    itemsMap.set(item.productId, { ...item, quantity: item.quantity || 1 });
  });

  // Merge Source List A items, resolving collisions
  sourceList.items.forEach(sourceItem => {
    const sourceQty = sourceItem.quantity || 1;

    if (itemsMap.has(sourceItem.productId)) {
      const existingItem = itemsMap.get(sourceItem.productId);

      // Keep the earliest addedAt timestamp
      const sourceTime = new Date(sourceItem.addedAt).getTime();
      const existingTime = new Date(existingItem.addedAt).getTime();
      const earliestAddedAt = sourceTime < existingTime ? sourceItem.addedAt : existingItem.addedAt;

      // Concatenate item-level notes with " | " separator
      const noteSource = (sourceItem.notes || '').trim();
      const noteTarget = (existingItem.notes || '').trim();
      let mergedNotes = '';
      if (noteSource && noteTarget) {
        mergedNotes = `${noteSource} | ${noteTarget}`;
      } else {
        mergedNotes = noteSource || noteTarget;
      }

      // Sum quantities on collision
      const mergedQty = existingItem.quantity + sourceQty;

      itemsMap.set(sourceItem.productId, {
        productId: sourceItem.productId,
        addedAt: earliestAddedAt,
        notes: mergedNotes,
        quantity: mergedQty
      });
    } else {
      itemsMap.set(sourceItem.productId, {
        productId: sourceItem.productId,
        addedAt: sourceItem.addedAt,
        notes: sourceItem.notes || '',
        quantity: sourceQty
      });
    }
  });

  const mergedItems = Array.from(itemsMap.values());

  // Name Handling
  if (customName && customName.trim() !== '') {
    targetList.name = customName.trim();
  }

  targetList.items = mergedItems;
  targetList.updatedAt = new Date().toISOString();

  // 4. Source Cleanup
  const newState = wishlists.filter(list => list.id !== sourceId);

  // 5. Data Persistence
  saveWishlists(newState);
  return true;
}

// --- Event Handlers ---

/**
 * Creates a new wishlist.
 */
createWishlistForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = newWishlistNameInput.value.trim();
  if (!name) return;

  const wishlists = getWishlists();

  const newList = {
    id: 'list_' + Date.now(),
    name: name,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    items: []
  };

  wishlists.push(newList);
  saveWishlists(wishlists);
  newWishlistNameInput.value = '';

  renderWishlists();
  renderCatalog();
  populateMergeDropdowns();
});

/**
 * Handles clicks within the Catalog (adding products to a wishlist).
 * Reads the chosen quantity from the number input on the card.
 */
catalogGrid.addEventListener('click', (e) => {
  if (e.target.classList.contains('add-to-wishlist-btn')) {
    const productId = e.target.getAttribute('data-product-id');
    const cardEl = e.target.closest('.product-card');
    const selectEl = cardEl.querySelector('.wishlist-select');
    const qtyInput = cardEl.querySelector('.qty-input');
    const wishlistId = selectEl.value;
    const quantity = Math.max(1, parseInt(qtyInput.value, 10) || 1);

    if (!wishlistId) {
      alert('Please select a wishlist from the dropdown first.');
      return;
    }

    const wishlists = getWishlists();
    const wishlist = wishlists.find(list => list.id === wishlistId);

    if (wishlist) {
      const existingItem = wishlist.items.find(item => item.productId === productId);
      if (existingItem) {
        // Product already exists — increment quantity instead of blocking
        existingItem.quantity = (existingItem.quantity || 1) + quantity;
        wishlist.updatedAt = new Date().toISOString();
        saveWishlists(wishlists);
        renderWishlists();
        renderCatalog();
        selectEl.value = '';
        qtyInput.value = '1';
        return;
      }

      wishlist.items.push({
        productId: productId,
        addedAt: new Date().toISOString(),
        notes: '',
        quantity: quantity
      });
      wishlist.updatedAt = new Date().toISOString();

      saveWishlists(wishlists);
      renderWishlists();
      renderCatalog();

      selectEl.value = '';
      qtyInput.value = '1';
    }
  }
});

/**
 * Handles wishlist dashboard interactions: delete list, remove item.
 */
wishlistContainer.addEventListener('click', (e) => {
  if (e.target.classList.contains('delete-wishlist-btn')) {
    const listId = e.target.getAttribute('data-list-id');
    let wishlists = getWishlists();

    if (confirm('Are you sure you want to delete this wishlist?')) {
      wishlists = wishlists.filter(list => list.id !== listId);
      saveWishlists(wishlists);
      renderWishlists();
      renderCatalog();
      populateMergeDropdowns();
    }
  }

  if (e.target.classList.contains('remove-item-btn')) {
    const listId = e.target.getAttribute('data-list-id');
    const productId = e.target.getAttribute('data-product-id');
    const wishlists = getWishlists();
    const wishlist = wishlists.find(list => list.id === listId);

    if (wishlist) {
      wishlist.items = wishlist.items.filter(item => item.productId !== productId);
      wishlist.updatedAt = new Date().toISOString();
      saveWishlists(wishlists);
      renderWishlists();
      renderCatalog();
    }
  }
});

/**
 * Handles note updates on Enter key.
 */
wishlistContainer.addEventListener('keypress', (e) => {
  if (e.target.classList.contains('notes-input') && e.key === 'Enter') {
    e.target.blur();
  }
  if (e.target.classList.contains('qty-edit-input') && e.key === 'Enter') {
    e.target.blur();
  }
});

/**
 * Handles note updates on focusout.
 */
wishlistContainer.addEventListener('focusout', (e) => {
  // Notes update
  if (e.target.classList.contains('notes-input')) {
    const listId = e.target.getAttribute('data-list-id');
    const productId = e.target.getAttribute('data-product-id');
    const newNotes = e.target.value.trim();

    const wishlists = getWishlists();
    const wishlist = wishlists.find(list => list.id === listId);

    if (wishlist) {
      const item = wishlist.items.find(it => it.productId === productId);
      if (item) {
        item.notes = newNotes;
        wishlist.updatedAt = new Date().toISOString();
        saveWishlists(wishlists);
        renderWishlists();
      }
    }
  }

  // Quantity update
  if (e.target.classList.contains('qty-edit-input')) {
    const listId = e.target.getAttribute('data-list-id');
    const productId = e.target.getAttribute('data-product-id');
    const newQty = Math.max(1, parseInt(e.target.value, 10) || 1);

    const wishlists = getWishlists();
    const wishlist = wishlists.find(list => list.id === listId);

    if (wishlist) {
      const item = wishlist.items.find(it => it.productId === productId);
      if (item) {
        item.quantity = newQty;
        wishlist.updatedAt = new Date().toISOString();
        saveWishlists(wishlists);
        renderWishlists();
      }
    }
  }
});

// Update Target dropdown when Source selection changes
mergeSourceSelect.addEventListener('change', () => {
  populateMergeDropdowns();
});

// Merge confirmation
confirmMergeBtn.addEventListener('click', () => {
  const sourceId = mergeSourceSelect.value;
  const targetId = mergeTargetSelect.value;
  const customName = mergeNewNameInput.value.trim();

  if (!sourceId || !targetId) {
    alert("Please select both a Source and a Target wishlist to merge.");
    return;
  }

  const success = executeMerge(sourceId, targetId, customName);
  if (success) {
    alert("Merge completed successfully!");
    mergeNewNameInput.value = '';
    renderWishlists();
    renderCatalog();
    populateMergeDropdowns();
  }
});

// Initial UI Render
renderCatalog();
renderWishlists();
populateMergeDropdowns();

/**
 * Runs a suite of verification test cases directly in the browser console.
 * Tests self-merge prevention, empty list checking, non-overlapping items,
 * duplicate timestamp comparisons, notes concatenation, and quantity summation.
 */
function runVerificationTests() {
  console.log("=== RUNNING DETAILED TEST SUITE ===");

  const originalState = getWishlists();
  const originalAlert = window.alert;
  const originalConfirm = window.confirm;
  const originalPrompt = window.prompt;

  // Mock standard window interaction triggers to prevent popup dialog blocks
  let alertCount = 0;
  let lastAlert = '';
  window.alert = (msg) => {
    alertCount++;
    lastAlert = msg;
    console.log(`[Alert Mocked]: "${msg}"`);
  };
  window.confirm = () => true;
  window.prompt = () => "Test Combined List";

  function assert(condition, message) {
    if (condition) {
      console.log(`%c[PASS] ${message}`, "color: #38d9a9; font-weight: bold;");
    } else {
      console.error(`[FAIL] ${message}`);
    }
  }

  try {
    // 1. The Self-Merge
    alertCount = 0;
    const selfList = {
      id: 'self_list',
      name: 'Self List',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [{ productId: 'prod_101', addedAt: new Date().toISOString(), notes: 'Note A', quantity: 1 }]
    };
    saveWishlists([selfList]);
    const selfRes = executeMerge('self_list', 'self_list');
    assert(selfRes === false, "Self-Merge: Function returns false");
    assert(alertCount > 0 && lastAlert.includes("Self-Merge Prevention"), "Self-Merge: Aborts with prevention warning alert");

    // 2. Empty Source List
    alertCount = 0;
    const emptySource = {
      id: 'empty_src',
      name: 'Empty Source List',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: []
    };
    const popTarget = {
      id: 'pop_tgt',
      name: 'Populated Target List',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [{ productId: 'prod_101', addedAt: new Date().toISOString(), notes: 'Initial note', quantity: 2 }]
    };
    saveWishlists([emptySource, popTarget]);
    const emptySrcRes = executeMerge('empty_src', 'pop_tgt');
    assert(emptySrcRes === false, "Empty Source: Function returns false");
    assert(alertCount > 0 && lastAlert.includes("has 0 items"), "Empty Source: Warning message alerts user");
    const afterEmptySrcState = getWishlists();
    const tgtStillIntact = afterEmptySrcState.find(l => l.id === 'pop_tgt');
    assert(tgtStillIntact && tgtStillIntact.items.length === 1, "Empty Source: Target list remains unmodified");

    // 3. Empty Target List
    const popSource = {
      id: 'pop_src',
      name: 'Populated Source List',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [{ productId: 'prod_101', addedAt: new Date().toISOString(), notes: 'Source notes', quantity: 3 }]
    };
    const emptyTarget = {
      id: 'empty_tgt',
      name: 'Empty Target List',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: []
    };
    saveWishlists([popSource, emptyTarget]);
    const emptyTgtRes = executeMerge('pop_src', 'empty_tgt', 'Custom Target Name');
    assert(emptyTgtRes === true, "Empty Target: Function returns true");
    const afterEmptyTgtState = getWishlists();
    const mergedTgt = afterEmptyTgtState.find(l => l.id === 'empty_tgt');
    const srcDeleted = !afterEmptyTgtState.some(l => l.id === 'pop_src');
    assert(srcDeleted, "Empty Target: Source list is deleted");
    assert(mergedTgt && mergedTgt.items.length === 1 && mergedTgt.items[0].productId === 'prod_101', "Empty Target: Items transferred to target");
    assert(mergedTgt && mergedTgt.name === 'Custom Target Name', "Empty Target: Custom target name applied");

    // 4. Both Lists Empty
    alertCount = 0;
    const emptyA = { id: 'empty_a', name: 'Empty A', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), items: [] };
    const emptyB = { id: 'empty_b', name: 'Empty B', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), items: [] };
    saveWishlists([emptyA, emptyB]);
    const bothEmptyRes = executeMerge('empty_a', 'empty_b');
    assert(bothEmptyRes === false, "Both Empty: Function returns false");
    assert(alertCount > 0, "Both Empty: Warning message is triggered");

    // 5. No Overlapping Items
    const listA = {
      id: 'list_a',
      name: 'List A',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [
        { productId: 'prod_101', addedAt: new Date().toISOString(), notes: 'Note A1', quantity: 1 },
        { productId: 'prod_102', addedAt: new Date().toISOString(), notes: 'Note A2', quantity: 2 }
      ]
    };
    const listB = {
      id: 'list_b',
      name: 'List B',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [
        { productId: 'prod_103', addedAt: new Date().toISOString(), notes: 'Note B1', quantity: 1 },
        { productId: 'prod_104', addedAt: new Date().toISOString(), notes: 'Note B2', quantity: 2 }
      ]
    };
    saveWishlists([listA, listB]);
    const noOverlapRes = executeMerge('list_a', 'list_b');
    assert(noOverlapRes === true, "No Overlap: Function returns true");
    const afterNoOverlapState = getWishlists();
    const finalB = afterNoOverlapState.find(l => l.id === 'list_b');
    assert(finalB && finalB.items.length === 4, "No Overlap: Target B contains all 4 items");
    assert(!afterNoOverlapState.some(l => l.id === 'list_a'), "No Overlap: Source A deleted");

    // 6. Duplicate Item (A is Older)
    const time10 = '2026-07-15T10:00:00.000Z';
    const time15 = '2026-07-15T10:15:00.000Z';
    const dupAOlder_A = {
      id: 'dup_a_older_a',
      name: 'List A',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [{ productId: 'prod_101', addedAt: time10, notes: 'A Older Note', quantity: 2 }]
    };
    const dupAOlder_B = {
      id: 'dup_a_older_b',
      name: 'List B',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [{ productId: 'prod_101', addedAt: time15, notes: 'B Newer Note', quantity: 3 }]
    };
    saveWishlists([dupAOlder_A, dupAOlder_B]);
    executeMerge('dup_a_older_a', 'dup_a_older_b');
    const finalAOlder = getWishlists().find(l => l.id === 'dup_a_older_b');
    assert(finalAOlder && finalAOlder.items.length === 1, "Duplicate A Older: Retained single keyboard");
    assert(finalAOlder && finalAOlder.items[0].addedAt === time10, "Duplicate A Older: Timestamp is earliest (10:00 AM)");
    assert(finalAOlder && finalAOlder.items[0].quantity === 5, "Duplicate A Older: Quantities summed correctly (5)");

    // 7. Duplicate Item (B is Older)
    const dupBOlder_A = {
      id: 'dup_b_older_a',
      name: 'List A',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [{ productId: 'prod_101', addedAt: time15, notes: 'A Newer Note', quantity: 1 }]
    };
    const dupBOlder_B = {
      id: 'dup_b_older_b',
      name: 'List B',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [{ productId: 'prod_101', addedAt: time10, notes: 'B Older Note', quantity: 4 }]
    };
    saveWishlists([dupBOlder_A, dupBOlder_B]);
    executeMerge('dup_b_older_a', 'dup_b_older_b');
    const finalBOlder = getWishlists().find(l => l.id === 'dup_b_older_b');
    assert(finalBOlder && finalBOlder.items.length === 1, "Duplicate B Older: Retained single keyboard");
    assert(finalBOlder && finalBOlder.items[0].addedAt === time10, "Duplicate B Older: Timestamp is earliest (10:00 AM)");

    // 8. Notes Concatenation (Both have notes)
    const notesBoth_A = {
      id: 'notes_both_a',
      name: 'List A',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [{ productId: 'prod_101', addedAt: time10, notes: 'Matte Black', quantity: 1 }]
    };
    const notesBoth_B = {
      id: 'notes_both_b',
      name: 'List B',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [{ productId: 'prod_101', addedAt: time15, notes: 'Need for office', quantity: 1 }]
    };
    saveWishlists([notesBoth_A, notesBoth_B]);
    executeMerge('notes_both_a', 'notes_both_b');
    const finalBothNotes = getWishlists().find(l => l.id === 'notes_both_b');
    const combinedNotes = finalBothNotes ? finalBothNotes.items[0].notes : '';
    assert(combinedNotes === 'Matte Black | Need for office' || combinedNotes === 'Need for office | Matte Black', 
      `Notes Both: Notes concatenated properly: "${combinedNotes}"`);

    // 9. Notes Concatenation (Only one has notes)
    const notesOne_A = {
      id: 'notes_one_a',
      name: 'List A',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [{ productId: 'prod_101', addedAt: time10, notes: 'Matte Black', quantity: 1 }]
    };
    const notesOne_B = {
      id: 'notes_one_b',
      name: 'List B',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [{ productId: 'prod_101', addedAt: time15, notes: '', quantity: 1 }]
    };
    saveWishlists([notesOne_A, notesOne_B]);
    executeMerge('notes_one_a', 'notes_one_b');
    const finalOneNotes = getWishlists().find(l => l.id === 'notes_one_b');
    const singleNote = finalOneNotes ? finalOneNotes.items[0].notes : '';
    assert(singleNote === 'Matte Black', `Notes One: Notes concatenated correctly: "${singleNote}"`);

  } catch (err) {
    console.error("Test execution threw error: ", err);
  } finally {
    // Restore original state
    saveWishlists(originalState);
    window.alert = originalAlert;
    window.confirm = originalConfirm;
    window.prompt = originalPrompt;
    renderWishlists();
    renderCatalog();
    populateMergeDropdowns();
    console.log("Restored original state. Testing complete.");
  }
}

// Expose state and merge functions to the window object for programmatic testing
window.getWishlists = getWishlists;
window.saveWishlists = saveWishlists;
window.executeMerge = executeMerge;
window.renderWishlists = renderWishlists;
window.renderCatalog = renderCatalog;
window.populateMergeDropdowns = populateMergeDropdowns;
window.runVerificationTests = runVerificationTests;
