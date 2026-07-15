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
 */
function renderCatalog() {
  const wishlists = getWishlists();
  catalogGrid.innerHTML = '';

  catalog.forEach(product => {
    const card = document.createElement('div');
    card.className = 'product-card';

    // 1. Create Product Metadata elements
    const img = document.createElement('img');
    img.src = product.imageUrl;
    img.alt = product.name;
    img.className = 'product-image';
    card.appendChild(img);

    const category = document.createElement('div');
    category.className = 'product-category';
    category.textContent = product.category;
    card.appendChild(category);

    const title = document.createElement('h3');
    title.className = 'product-title';
    title.textContent = product.name;
    card.appendChild(title);

    const price = document.createElement('div');
    price.className = 'product-price';
    price.textContent = `$${product.price.toFixed(2)}`;
    card.appendChild(price);

    const stock = document.createElement('div');
    if (product.inStock) {
      stock.className = 'in-stock-badge';
      stock.textContent = '● In Stock';
    } else {
      stock.className = 'out-of-stock';
      stock.textContent = '○ Out of Stock';
    }
    card.appendChild(stock);

    // 2. Build Actions container
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'wishlist-actions';

    const selectEl = document.createElement('select');
    selectEl.className = 'wishlist-select';
    selectEl.id = `select-${product.id}`;
    if (!product.inStock) selectEl.disabled = true;

    const defaultOpt = document.createElement('option');
    defaultOpt.value = '';
    defaultOpt.textContent = 'Select Wishlist...';
    selectEl.appendChild(defaultOpt);

    wishlists.forEach(list => {
      const opt = document.createElement('option');
      opt.value = list.id;
      opt.textContent = list.name; // Strictly use textContent for XSS protection
      selectEl.appendChild(opt);
    });
    actionsDiv.appendChild(selectEl);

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

  wishlists.forEach(list => {
    const card = document.createElement('div');
    card.className = 'wishlist-card';

    // 1. Create header with list name and delete button
    const headerDiv = document.createElement('div');
    headerDiv.className = 'wishlist-header';

    const titleContainer = document.createElement('div');
    titleContainer.style.maxWidth = 'calc(100% - 80px)';
    titleContainer.style.overflow = 'hidden';

    const nameHeading = document.createElement('h4');
    nameHeading.className = 'wishlist-name';
    nameHeading.textContent = list.name; // Strictly use textContent for XSS protection
    titleContainer.appendChild(nameHeading);

    // Calculate total value of items in this wishlist
    let totalValue = 0;
    list.items.forEach(item => {
      const product = catalog.find(p => p.id === item.productId);
      if (product) totalValue += product.price;
    });

    const summaryText = document.createElement('small');
    summaryText.className = 'wishlist-summary';
    summaryText.textContent = `Total: $${totalValue.toFixed(2)} · ${list.items.length} items`;
    titleContainer.appendChild(summaryText);
    headerDiv.appendChild(titleContainer);

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn btn-danger delete-wishlist-btn';
    deleteBtn.textContent = 'Delete';
    deleteBtn.setAttribute('data-list-id', list.id);
    headerDiv.appendChild(deleteBtn);

    card.appendChild(headerDiv);

    // 2. Render items container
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
          const itemDiv = document.createElement('div');
          itemDiv.className = 'wishlist-item';

          const detailsDiv = document.createElement('div');
          detailsDiv.className = 'wishlist-item-details';

          // Strong product title
          const itemTitle = document.createElement('strong');
          itemTitle.textContent = product.name;
          detailsDiv.appendChild(itemTitle);

          // Price label
          const itemPrice = document.createTextNode(` - $${product.price.toFixed(2)}`);
          detailsDiv.appendChild(itemPrice);

          // Notes display
          const notesDisplay = document.createElement('div');
          notesDisplay.className = 'wishlist-item-notes';
          notesDisplay.textContent = `Notes: ${item.notes || 'None'}`; // Safe rendering
          detailsDiv.appendChild(notesDisplay);

          // Notes input field
          const notesInput = document.createElement('input');
          notesInput.type = 'text';
          notesInput.className = 'notes-input';
          notesInput.value = item.notes || '';
          notesInput.placeholder = 'Update notes...';
          notesInput.setAttribute('data-list-id', list.id);
          notesInput.setAttribute('data-product-id', product.id);
          detailsDiv.appendChild(notesInput);

          itemDiv.appendChild(detailsDiv);

          // Remove item button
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
  
  // Store current selections to restore them if possible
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
    // Populate Source select
    const sourceOpt = document.createElement('option');
    sourceOpt.value = list.id;
    sourceOpt.textContent = list.name; // XSS Safe
    if (list.id === currentSourceVal) sourceOpt.selected = true;
    mergeSourceSelect.appendChild(sourceOpt);

    // Populate Target select
    const targetOpt = document.createElement('option');
    targetOpt.value = list.id;
    targetOpt.textContent = list.name; // XSS Safe
    if (list.id === currentTargetVal) targetOpt.selected = true;

    // Dropdown Protection: disable target if it matches selected source
    if (list.id === mergeSourceSelect.value && mergeSourceSelect.value !== '') {
      targetOpt.disabled = true;
    }
    mergeTargetSelect.appendChild(targetOpt);
  });
}

/**
 * Core engine logic for merging list A (source) into list B (target).
 * Handles deduplication, timestamp priority, notes concatenation, and deletion of source.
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

  // 3. Strict Deduplication using Map to guarantee no duplicate productIds
  const itemsMap = new Map();

  // Populate Map with Target List B items first
  targetList.items.forEach(item => {
    itemsMap.set(item.productId, { ...item });
  });

  // Merge Source List A items into Map, resolving collisions deterministically
  sourceList.items.forEach(sourceItem => {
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

      itemsMap.set(sourceItem.productId, {
        productId: sourceItem.productId,
        addedAt: earliestAddedAt,
        notes: mergedNotes
      });
    } else {
      // Safe migration for unique source items
      itemsMap.set(sourceItem.productId, {
        productId: sourceItem.productId,
        addedAt: sourceItem.addedAt,
        notes: sourceItem.notes || ''
      });
    }
  });

  const mergedItems = Array.from(itemsMap.values());

  // Name Handling: Use custom name if provided, otherwise retain original name by default
  if (customName && customName.trim() !== '') {
    targetList.name = customName.trim();
  }

  // Set merged items and update target list's updatedAt
  targetList.items = mergedItems;
  targetList.updatedAt = new Date().toISOString();

  // 4. Source Cleanup: Completely delete source list
  const newState = wishlists.filter(list => list.id !== sourceId);

  // 5. Data Persistence
  saveWishlists(newState);
  return true;
}

// --- Event Handlers & Subscriptions ---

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
  
  // Re-render components
  renderWishlists();
  renderCatalog();
  populateMergeDropdowns();
});

/**
 * Handles clicks within the Catalog (adding products to a wishlist).
 */
catalogGrid.addEventListener('click', (e) => {
  if (e.target.classList.contains('add-to-wishlist-btn')) {
    const productId = e.target.getAttribute('data-product-id');
    const cardEl = e.target.closest('.product-card');
    const selectEl = cardEl.querySelector('.wishlist-select');
    const wishlistId = selectEl.value;

    if (!wishlistId) {
      alert('Please select a wishlist from the dropdown first.');
      return;
    }

    const wishlists = getWishlists();
    const wishlist = wishlists.find(list => list.id === wishlistId);

    if (wishlist) {
      // Check if product is already in the wishlist
      const alreadyExists = wishlist.items.some(item => item.productId === productId);
      if (alreadyExists) {
        alert(`This product is already in the "${wishlist.name}" wishlist.`);
        return;
      }

      wishlist.items.push({
        productId: productId,
        addedAt: new Date().toISOString(),
        notes: ''
      });
      wishlist.updatedAt = new Date().toISOString();

      saveWishlists(wishlists);
      renderWishlists();
      
      // Reset select dropdown
      selectEl.value = '';
    }
  }
});

/**
 * Handles interactions inside the Wishlist Dashboard (removal, updating notes, deleting wishlists).
 */
wishlistContainer.addEventListener('click', (e) => {
  // Delete Wishlist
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

  // Remove Item from Wishlist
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
    }
  }
});

/**
 * Handles note updates inside the wishlist items.
 */
wishlistContainer.addEventListener('keypress', (e) => {
  if (e.target.classList.contains('notes-input') && e.key === 'Enter') {
    e.target.blur(); // Triggers focusout
  }
});

wishlistContainer.addEventListener('focusout', (e) => {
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
});

// Update Target dropdown options when Source selection changes
mergeSourceSelect.addEventListener('change', () => {
  populateMergeDropdowns();
});

// Click listener for Merge confirmation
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
    mergeNewNameInput.value = ''; // Clear custom name input
    renderWishlists();
    renderCatalog();
    populateMergeDropdowns();
  }
});

// Initial UI Render & Merge setup
renderCatalog();
renderWishlists();
populateMergeDropdowns();

// Expose state and merge functions to the window object for programmatic verification console testing
window.getWishlists = getWishlists;
window.saveWishlists = saveWishlists;
window.executeMerge = executeMerge;
window.renderWishlists = renderWishlists;
window.renderCatalog = renderCatalog;
window.populateMergeDropdowns = populateMergeDropdowns;
