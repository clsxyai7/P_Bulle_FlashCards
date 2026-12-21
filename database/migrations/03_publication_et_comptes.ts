import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    // Les decks existants restent privés.
    this.schema.alterTable('decks', (table) => {
      table.boolean('published').notNullable().defaultTo(false)
    })

    this.schema.alterTable('users', (table) => {
      table.boolean('admin').notNullable().defaultTo(false)
      table.string('username', 80).nullable().unique()
      table.string('photo').nullable()
    })
  }

  async down() {
    this.schema.alterTable('decks', (table) => {
      table.dropColumn('published')
    })
    this.schema.alterTable('users', (table) => {
      table.dropUnique(['username'])
      table.dropColumns('admin', 'username', 'photo')
    })
  }
}
