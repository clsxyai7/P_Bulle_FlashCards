import { DeckSchema } from '#database/schema'
import { hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import Card from '#models/card'

export default class Deck extends DeckSchema {
  // Un deck contient plusieurs cartes.
  @hasMany(() => Card)
  declare cards: HasMany<typeof Card>
}
