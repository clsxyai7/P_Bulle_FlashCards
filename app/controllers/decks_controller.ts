import DeckPolicy from '#policies/deck_policy'
import Deck from '#models/deck'
import { deckValidator } from '#validators/deck'
import type { HttpContext } from '@adonisjs/core/http'

export default class DecksController {
  // Afficher les decks du compte connecté et compter leurs cartes.
  async index({ auth, view }: HttpContext) {
    const liste = Deck.query()
    if (!auth.user!.isAdmin) {
      liste.where('user_id', auth.user!.id)
    }
    const decks = await liste.withCount('cards').orderBy('created_at', 'desc')

    return view.render('pages/decks/index', { decks })
  }

  // Afficher le formulaire d'ajout.
  async create({ view, bouncer, session, response }: HttpContext) {
    if (await bouncer.with(DeckPolicy).denies('create')) {
      session.flash('error', 'Vous n’avez pas les droits pour cette action.')
      return response.redirect().toRoute('decks.index')
    }

    return view.render('pages/decks/create')
  }

  // Ajouter un deck.
  async store({ auth, request, session, response, bouncer }: HttpContext) {
    if (await bouncer.with(DeckPolicy).denies('create')) {
      session.flash('error', 'Vous n’avez pas les droits pour cette action.')
      return response.redirect().toRoute('decks.index')
    }

    const { title, description } = await request.validateUsing(deckValidator)
    const userId = auth.user!.id

    // Deux comptes peuvent utiliser le même titre.
    const doublon = await Deck.findBy({ user_id: userId, title })
    if (doublon) {
      session.flash('duplicate', 'Ce deck existe déjà.')
      return response.redirect().toRoute('decks.create')
    }

    await Deck.create({ title, description, userId })
    session.flash('success', 'Le deck a été créé.')
    return response.redirect().toRoute('decks.index')
  }

  // Afficher le deck et ses cartes.
  async show({ params, view, bouncer, session, response }: HttpContext) {
    const deck = await Deck.findOrFail(params.id)

    if (await bouncer.with(DeckPolicy).denies('show', deck)) {
      session.flash('error', 'Vous n’avez pas les droits pour cette action.')
      return response.redirect().toRoute('decks.index')
    }

    await deck.load('cards', (query) => query.orderBy('id'))

    return view.render('pages/decks/show', { deck })
  }

  // Remplir le formulaire avec les données du deck.
  async edit({ params, view, bouncer, session, response }: HttpContext) {
    const deck = await Deck.findOrFail(params.id)

    if (await bouncer.with(DeckPolicy).denies('edit', deck)) {
      session.flash('error', 'Vous n’avez pas les droits pour cette action.')
      return response.redirect().toRoute('decks.index')
    }

    return view.render('pages/decks/edit', { deck })
  }

  // Modifier un deck.
  async update({ params, request, session, response, bouncer }: HttpContext) {
    const deck = await Deck.findOrFail(params.id)

    if (await bouncer.with(DeckPolicy).denies('edit', deck)) {
      session.flash('error', 'Vous n’avez pas les droits pour cette action.')
      return response.redirect().toRoute('decks.index')
    }

    const { title, description } = await request.validateUsing(deckValidator)

    // On ignore le deck actuel pour pouvoir garder son titre.
    const doublon = await Deck.query()
      .where('user_id', deck.userId)
      .where('title', title)
      .whereNot('id', deck.id)
      .first()

    if (doublon) {
      session.flash('duplicate', 'Ce deck existe déjà.')
      return response.redirect().toRoute('decks.edit', { id: deck.id })
    }

    deck.merge({ title, description })
    await deck.save()
    session.flash('success', 'Le deck a été modifié.')
    return response.redirect().toRoute('decks.index')
  }

  // MySQL supprime aussi les cartes du deck.
  async destroy({ params, session, response, bouncer }: HttpContext) {
    const deck = await Deck.findOrFail(params.id)

    if (await bouncer.with(DeckPolicy).denies('destroy', deck)) {
      session.flash('error', 'Vous n’avez pas les droits pour cette action.')
      return response.redirect().toRoute('decks.index')
    }

    await deck.delete()

    session.flash('success', 'Le deck a été supprimé.')
    return response.redirect().toRoute('decks.index')
  }

  // Publier un deck ou le remettre en privé.
  async publier({ params, response, session, bouncer }: HttpContext) {
    const deck = await Deck.findOrFail(params.id)

    if (await bouncer.with(DeckPolicy).denies('publier', deck)) {
      session.flash('error', 'Vous n’avez pas les droits pour cette action.')
      return response.redirect().toRoute('decks.index')
    }

    const carte = await deck.related('cards').query().first()

    if (!carte) {
      session.flash('error', 'Ajoutez une carte avant de publier ce deck.')
    } else {
      deck.published = !deck.published
      await deck.save()
      session.flash('success', deck.published ? 'Deck publié.' : 'Deck remis en privé.')
    }
    return response.redirect().toRoute('decks.index')
  }

  // Tous les comptes peuvent consulter les decks publiés.
  async publies({ view }: HttpContext) {
    const decks = await Deck.query().where('published', true).orderBy('title')
    return view.render('pages/decks/publies', { decks })
  }

  async consulter({ params, view }: HttpContext) {
    const deck = await Deck.findByOrFail({ id: params.id, published: true })
    await deck.load('cards')
    return view.render('pages/decks/consulter', { deck })
  }
}
