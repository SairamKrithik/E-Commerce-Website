# E-Commerce Storefront & Wishlist Merge Architecture (v1 Spec)

## 1. Overview & Constraints
This project is a static, client-side e-commerce storefront with multi-wishlist management and list-merging capabilities. 
* **Hosting Environment:** GitHub Pages (Static HTML/CSS/JS or React + Vite via static export).
* **Persistence Layer:** Browser `localStorage` (No backend database).
* **Core Functionality:** Product browsing, creating/managing multiple distinct wishlists, adding items to specific lists, and merging two wishlists into one.

---

## 2. Data Models (The "Shape")

### A. Product Model
Products represent the static catalog available in the storefront.
```json
{
  "id": "prod_101",
  "name": "Ergonomic Mechanical Keyboard",
  "price": 129.99,
  "category": "Accessories",
  "imageUrl": "[https://via.placeholder.com/150](https://via.placeholder.com/150)",
  "inStock": true
}
B. Wishlist Item Model
Represents an instance of a product inside a wishlist.

JSON
{
  "productId": "prod_101",
  "addedAt": "2026-07-15T09:38:00.000Z",
  "notes": "Color preference: Matte Black"
}
C. Wishlist Model
Represents a distinct user-created list.

JSON
{
  "id": "list_alpha",
  "name": "Workspace Setup 2026",
  "createdAt": "2026-07-15T09:00:00.000Z",
  "updatedAt": "2026-07-15T09:38:00.000Z",
  "items": [
    { "productId": "prod_101", "addedAt": "2026-07-15T09:38:00.000Z" }
  ]
}
3. The Merge Engine (Core Requirement)
When a user initiates a merge between Source List (A) and Target List (B), the system executes the following deterministic logic:

A. Conflict Resolution & Deduplication Rule
Rule: A wishlist cannot contain duplicate productId entries.

Collision Handling: If productId exists in both List A and List B:

Retain a single instance of the product.

Preserve the earliest addedAt timestamp between the two entries.

If item-level notes exist, concatenate them with a separator (e.g., "Note A | Note B").

B. List Lifecycle Strategy
Action: Combine all deduplicated items into Target List (B).

Name Handling: Target List (B) retains its original name by default, or prompts the user for a new combined name (e.g., "Workspace Setup + Birthday Gifts").

Source Cleanup: Source List (A) is explicitly deleted after a successful merge to prevent orphaned duplicates and state confusion.

Edge Cases Handled:

Merging an empty list into a populated list (No-op / Safe copy).

Merging two lists with 100% identical items (Results in a single list with no duplicate items).

Attempting to merge a list into itself (Disabled in UI / Prevented in logic).

4. State Management & Storage Architecture
Because this runs entirely on client-side state, data flow follows a unidirectional read/write pattern to localStorage:

[ UI Components / DOM ]
       ▲         │
  Read │         │ Dispatch Action (Add, Delete, Merge)
       │         ▼
[ State Controller / Store ]
       ▲         │
  Load │         │ Save (JSON.stringify)
       │         ▼
[ Browser localStorage ("store_wishlists_v1") ]
Initialization: On initial load, check localStorage for key store_wishlists_v1. If null, initialize with a default "My First Wishlist" array.

Atomic Writes: Every mutation (creating a list, adding an item, merging lists) must immediately serialize and write the entire wishlist state back to localStorage before re-rendering the UI.

5. UI/UX Component Layout
Catalog View (Main Grid): Displays products with an "Add to Wishlist" action. Clicking opens a modal/dropdown to select which wishlist to add to (or create a new one inline).

Wishlist Drawer/Dashboard: Lists all active wishlists as expandable cards showing their item count and total value.

The Merge Modal:

Dropdown 1: Select Source List.

Dropdown 2: Select Target List (filters out Source List to prevent self-merging).

Preview Section: Shows a summary of the resulting combined list count and warns that the Source List will be archived/deleted.

Action Button: "Confirm & Merge".

6. Execution Roadmap for 90-Minute Build
Phase 1: Scaffolding & State (Mins 0–20)

Initialize Vite + React (or vanilla JS modular structure).

Implement the localStorage wrapper and dummy product catalog.

Phase 2: Core Storefront & Wishlist CRUD (Mins 20–50)

Render product grid.

Build UI to create new lists, delete lists, and add/remove items from specific lists.

Phase 3: The Merge Feature & Edge Cases (Mins 50–75)

Write the pure utility function mergeWishlists(listA, listB).

Write unit tests or console assertions for deduplication and edge cases.

Connect the merge UI modal to the logic.

Phase 4: Deployment & Verification (Mins 75–90)

Push to GitHub, run npm run deploy (using gh-pages).

Verify persistence across browser refreshes on the live GitHub Pages URL.

Export chat transcripts and submit.