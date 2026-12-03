const DATABASE_NAME = 'remember_posts'
const DATABASE_VERSION = 1
const STORE_NAME = 'posts'

// Открытие локального хранилища

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(
      DATABASE_NAME,
      DATABASE_VERSION
    )

    request.onupgradeneeded = () => {
      const database = request.result

      const store = database.createObjectStore(
        STORE_NAME,
        { keyPath: 'id' }
      )

      store.createIndex('pageId', 'pageId')
      store.createIndex('albumId', 'albumId')
    }

    request.onsuccess = () => {
      resolve(request.result)
    }

    request.onerror = () => {
      reject(request.error)
    }
  })
}

// Выполнение операции с хранилищем

async function runTransaction(mode, operation) {
  const database = await openDatabase()

  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(
        STORE_NAME,
        mode
      )

      const store = transaction.objectStore(
        STORE_NAME
      )

      let request

      transaction.oncomplete = () => {
        resolve(request?.result)
      }

      transaction.onabort = () => {
        reject(
          transaction.error ??
          new Error('Операция отменена')
        )
      }

      try {
        request = operation(store)
      } catch (error) {
        transaction.abort()
        reject(error)
      }
    })
  } finally {
    database.close()
  }
}

// Сохранение поста

export function savePost(post) {
  return runTransaction(
    'readwrite',
    (store) => store.add(post)
  )
}

// Получение постов конкретной страницы

export function loadPosts(pageId) {
  return runTransaction(
    'readonly',
    (store) => store.index('pageId').getAll(pageId)
  )
}

// Получение воспоминаний всех страниц альбома

export function loadPostsByAlbum(albumId) {
  return runTransaction(
    'readonly',
    (store) => store.index('albumId').getAll(albumId)
  )
}

// Удаление постов по идентификатору

function deletePosts(indexName, id) {
  return runTransaction('readwrite', (store) => {
    const request = store
      .index(indexName)
      .openKeyCursor(IDBKeyRange.only(id))

    request.onsuccess = () => {
      const cursor = request.result

      if (cursor) {
        store.delete(cursor.primaryKey)
        cursor.continue()
      }
    }
  })
}

// Удаление постов страницы

export function deletePostsByPage(pageId) {
  return deletePosts('pageId', pageId)
}

// Удаление постов альбома

export function deletePostsByAlbum(albumId) {
  return deletePosts('albumId', albumId)
}

// Обновление поста

export function updatePost(post) {
  return runTransaction(
    'readwrite',
    (store) => store.put(post)
  )
}

// Удаление поста

export function deletePost(postId) {
  return runTransaction(
    'readwrite',
    (store) => store.delete(postId)
  )
}