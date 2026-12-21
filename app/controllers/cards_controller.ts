import CardPolicy from '#policies/card_policy'
import Card from '#models/card'
import Deck from '#models/deck'
import { cardValidator } from '#validators/card'
import type { HttpContext } from '@adonisjs/core/http'

export default class CardsController {
  // Afficher le formulaire d'ajout dans le deck choisi.
  async create({ params, view, bouncer, session, response }: HttpContext) {
    const deck = await Deck.findOrFail(params.deckId)

    if (await bouncer.with(CardPolicy).denies('create', deck)) {
      session.flash('error', 'Vous navez pas les droits pour cette action.')
      return response.redirect().toRoute('decks.index')
    }

    return view.render('pages/cards/create', { deck })
  }

  // Ajouter une carte.
  async store({ params, request, session, response, bouncer }: HttpContext) {
    const deck = await Deck.findOrFail(params.deckId)

    if (await bouncer.with(CardPolicy).denies('create', deck)) {
      session.flash('error', 'Vous navez pas les droits pour cette action.')
      return response.redirect().toRoute('decks.index')
    }

    const { question, answer } = await request.validateUsing(cardValidator)

    // Une question ne doit apparaître qu'une fois dans ce deck.
    const doublon = await Card.findBy({ deck_id: deck.id, question })
    if (doublon) {
      session.flash('duplicate', 'Cette question existe déjà dans ce deck.')
      return response.redirect().toRoute('cards.create', { deckId: deck.id })
    }

    await Card.create({ question, answer, deckId: deck.id })
    session.flash('success', 'La carte a été ajoutée.')
    return response.redirect().toRoute('decks.show', { id: deck.id })
  }

  // Afficher une carte.
  async show({ params, view, bouncer, session, response }: HttpContext) {
    const card = await Card.findOrFail(params.id)
    const deck = await Deck.findOrFail(card.deckId)

    if (await bouncer.with(CardPolicy).denies('show', deck)) {
      session.flash('error', 'Vous n’avez pas les droits pour cette action.')
      return response.redirect().toRoute('decks.index')
    }

    return view.render('pages/cards/show', { card, deck })
  }

  // Afficher la question et la réponse dans le formulaire.
  async edit({ params, view, bouncer, session, response }: HttpContext) {
    const card = await Card.findOrFail(params.id)
    const deck = await Deck.findOrFail(card.deckId)

    if (await bouncer.with(CardPolicy).denies('edit', deck)) {
      session.flash('error', 'Vous n’avez pas les droits pour cette action.')
      return response.redirect().toRoute('decks.index')
    }

    return view.render('pages/cards/edit', { card })
  }

  // Modifier une carte.
  async update({ params, request, session, response, bouncer }: HttpContext) {
    const card = await Card.findOrFail(params.id)
    const deck = await Deck.findOrFail(card.deckId)

    if (await bouncer.with(CardPolicy).denies('edit', deck)) {
      session.flash('error', 'Vous n’avez pas les droits pour cette action.')
      return response.redirect().toRoute('decks.index')
    }

    const { question, answer } = await request.validateUsing(cardValidator)

    // On peut changer la réponse sans changer la question.
    const doublon = await Card.query()
      .where('deck_id', card.deckId)
      .where('question', question)
      .whereNot('id', card.id)
      .first()

    if (doublon) {
      session.flash('duplicate', 'Cette question existe déjà dans ce deck.')
      return response.redirect().toRoute('cards.edit', { id: card.id })
    }

    card.merge({ question, answer })
    await card.save()
    session.flash('success', 'La carte a été modifiée.')
    return response.redirect().toRoute('decks.show', { id: card.deckId })
  }

  // Supprimer la carte et revenir au deck.
  async destroy({ params, session, response, bouncer }: HttpContext) {
    const card = await Card.findOrFail(params.id)
    const deck = await Deck.findOrFail(card.deckId)

    if (await bouncer.with(CardPolicy).denies('destroy', deck)) {
      session.flash('error', 'Vous n’avez pas les droits pour cette action.')
      return response.redirect().toRoute('decks.index')
    }

    await card.delete()

    // Si on retire la dernière carte, le deck redevient privé.
    const autreCarte = await Card.findBy('deck_id', deck.id)
    if (!autreCarte && deck.published) {
      deck.published = false
      await deck.save()
      session.flash('success', 'Dernière carte supprimée. Le deck est maintenant privé.')
      return response.redirect().toRoute('decks.show', { id: deck.id })
    }

    session.flash('success', 'La carte a été supprimée.')
    return response.redirect().toRoute('decks.show', { id: card.deckId })
  }
}
