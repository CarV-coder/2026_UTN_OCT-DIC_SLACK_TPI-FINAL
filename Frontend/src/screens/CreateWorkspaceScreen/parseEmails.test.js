import { describe, expect, it } from 'vitest'
import { parseEmails } from './parseEmails'

describe('parseEmails', () => {
  it('devuelve un array vacío para texto vacío o undefined', () => {
    expect(parseEmails()).toEqual([])
    expect(parseEmails('')).toEqual([])
    expect(parseEmails('   ')).toEqual([])
  })

  it('separa por comas, espacios, punto y coma y saltos de línea', () => {
    expect(
      parseEmails('ana@test.com, luis@test.com;pepe@test.com\nmaria@test.com  juan@test.com')
    ).toEqual([
      'ana@test.com',
      'luis@test.com',
      'pepe@test.com',
      'maria@test.com',
      'juan@test.com'
    ])
  })

  it('normaliza a minúsculas y quita espacios alrededor', () => {
    expect(parseEmails('  ANA@Test.COM ,  Luis@Test.com  ')).toEqual([
      'ana@test.com',
      'luis@test.com'
    ])
  })

  it('deduplica repeticiones conservando el orden', () => {
    expect(
      parseEmails('ana@test.com, ANA@test.com; luis@test.com, ana@test.com')
    ).toEqual(['ana@test.com', 'luis@test.com'])
  })

  it('descarta separadores repetidos y tokens vacíos', () => {
    expect(parseEmails(',, ;  ,')).toEqual([])
  })
})
