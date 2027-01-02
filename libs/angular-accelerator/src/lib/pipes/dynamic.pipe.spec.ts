import { CurrencyPipe, DatePipe } from '@angular/common'
import { TestBed } from '@angular/core/testing'
import { DynamicPipe } from './dynamic.pipe'

describe('DynamicPipe', () => {
  let pipe: DynamicPipe

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [DynamicPipe] })
    pipe = TestBed.inject(DynamicPipe)
  })

  it('given no required pipe when transformed then the value is unchanged', () => {
    expect(pipe.transform(42)).toBe(42)
  })

  it('given a required pipe with an argument when transformed then the pipe formats the value', () => {
    expect(pipe.transform('2024-01-02', DatePipe, 'yyyy')).toBe('2024')
  })

  it('given the currency pipe as required pipe when transformed then the application locale is used', () => {
    expect(pipe.transform(5, CurrencyPipe, 'EUR')).toBe('€5.00')
  })

  it('given no pipe token when transform2 is called then the value is unchanged', () => {
    expect(pipe.transform2(1234.5, undefined)).toBe(1234.5)
  })

  it('given the decimal token when transform2 is called then the number is formatted', () => {
    expect(pipe.transform2(1234.5, 'decimal', '1.0-0')).toBe('1,235')
  })

  it('given the currency token when transform2 is called then the amount is formatted', () => {
    expect(pipe.transform2(5, 'currency', 'EUR')).toBe('€5.00')
  })

  it('given the date token with several arguments when transform2 is called then all are applied', () => {
    expect(pipe.transform2('2024-01-02T23:30:00Z', 'date', 'yyyy-MM-dd HH', '+0100')).toBe('2024-01-03 00')
  })

  it('given an unknown token when transform2 is called then the value is unchanged', () => {
    expect(pipe.transform2('x', 'foo')).toBe('x')
  })

  it('given a token naming an inherited object member when transform2 is called then the value is unchanged', () => {
    expect(pipe.transform2('x', 'toString')).toBe('x')
  })
})
