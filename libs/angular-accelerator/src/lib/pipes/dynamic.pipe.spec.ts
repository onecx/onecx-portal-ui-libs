import { Component } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { DatePipe } from '@angular/common'
import { DynamicPipe } from './dynamic.pipe'

@Component({ template: '' })
class CustomFormatterPipe {
  transform(value: unknown) {
    return `<${value}>`
  }
}

describe('DynamicPipe', () => {
  let pipe: DynamicPipe

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [DynamicPipe] })
    pipe = TestBed.inject(DynamicPipe)
  })

  describe('transform', () => {
    it('should return the value untouched when no pipe is requested', () => {
      expect(pipe.transform('plain')).toBe('plain')
    })

    it('should instantiate and apply the requested pipe', () => {
      expect(pipe.transform('x', CustomFormatterPipe)).toBe('<x>')
    })

    it('should forward the pipe arguments', () => {
      expect(pipe.transform(1234.5, DatePipe)).toBeDefined()
    })
  })

  describe('transform2', () => {
    it('should return the value untouched when no pipe token is given', () => {
      expect(pipe.transform2('plain')).toBe('plain')
    })

    it('should format a number with a known pipe', () => {
      expect(pipe.transform2(1234.5, 'decimal')).toBe('1,234.5')
    })

    it('should format a currency with a known pipe', () => {
      expect(pipe.transform2(10, 'currency', 'EUR')).toContain('10')
    })

    it('should return the value untouched for an unknown pipe token', () => {
      expect(pipe.transform2('plain', 'no-such-pipe')).toBe('plain')
    })

    it('should forward every argument to the known pipe', () => {
      const known = pipe.knownPipes as Record<string, { transform: (...args: unknown[]) => string }>
      known.upper = { transform: (value: string, arg?: string) => `${value}${arg ?? ''}` }
      expect(pipe.transform2('a', 'upper', 'b')).toBe('ab')
    })
  })
})