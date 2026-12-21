import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

import { controllers } from '#generated/controllers'
import DecksController from '#controllers/decks_controller'
import CardsController from '#controllers/cards_controller'

// La page des decks demande une connexion.
router.get('/', ({ response }) => response.redirect('/decks')).as('home')

// Routes visiteurs : connexion et inscription
router
  .group(() => {
    router.get('/login', [controllers.Session, 'create']).as('session.create')
    router.post('/login', [controllers.Session, 'store']).as('session.store')
    router.get('/signup', [controllers.NewAccount, 'create']).as('new_account.create')
    router.post('/signup', [controllers.NewAccount, 'store']).as('new_account.store')
  })
  .use(middleware.guest())

// Routes utilisateurs authentifiés
router
  .group(() => {
    router.post('/logout', [controllers.Session, 'destroy']).as('session.destroy')
    router.get('/dashboard', async ({ response }) => response.redirect('/decks')).as('dashboard')

    router.get('/photo', [controllers.Session, 'photo']).as('session.photo')

    // Publication des decks
    router.get('/publications', [DecksController, 'publies']).as('decks.publies')
    router.get('/publications/:id', [DecksController, 'consulter']).as('decks.consulter')
    router.post('/decks/:id/publier', [DecksController, 'publier']).as('decks.publier')

    // Decks
    router.get('/decks', [DecksController, 'index']).as('decks.index')
    router.get('/decks/new', [DecksController, 'create']).as('decks.create')
    router.post('/decks', [DecksController, 'store']).as('decks.store')
    router.get('/decks/:id', [DecksController, 'show']).as('decks.show')
    router.get('/decks/:id/edit', [DecksController, 'edit']).as('decks.edit')
    router.put('/decks/:id', [DecksController, 'update']).as('decks.update')
    router.delete('/decks/:id', [DecksController, 'destroy']).as('decks.destroy')

    // Cartes
    router.get('/decks/:deckId/cards/new', [CardsController, 'create']).as('cards.create')
    router.post('/decks/:deckId/cards', [CardsController, 'store']).as('cards.store')
    router.get('/cards/:id', [CardsController, 'show']).as('cards.show')
    router.get('/cards/:id/edit', [CardsController, 'edit']).as('cards.edit')
    router.put('/cards/:id', [CardsController, 'update']).as('cards.update')
    router.delete('/cards/:id', [CardsController, 'destroy']).as('cards.destroy')
  })
  .use(middleware.auth())
