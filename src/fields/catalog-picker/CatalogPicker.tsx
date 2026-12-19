'use client'

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'

import { type PickerOption, moveValue, toggleValue, withUnresolved } from './options'
import './catalog-picker.scss'

export interface CatalogPickerProps {
  mode: 'single' | 'multi'
  values: string[]
  onChange: (values: string[]) => void
  /** Empty query = browse the first page; otherwise search. */
  search: (query: string) => Promise<PickerOption[]>
  /** Resolves stored values to displayable rows (image, price...). */
  resolve: (values: string[]) => Promise<PickerOption[]>
  placeholder?: string
  readOnly?: boolean
  invalid?: boolean
  maxItems?: number
}

const DEBOUNCE_MS = 250

function Thumb({ option }: { option: PickerOption }) {
  return option.imageUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- admin-only thumbnail from an external catalog host
    <img className="catalog-picker__thumb" src={option.imageUrl} alt="" loading="lazy" />
  ) : (
    <span className="catalog-picker__thumb catalog-picker__thumb--empty" aria-hidden>
      {option.title.slice(0, 1).toUpperCase()}
    </span>
  )
}

function Row({ option, children }: { option: PickerOption; children?: React.ReactNode }) {
  return (
    <>
      {(option.depth ?? 0) > 0 && <span style={{ width: (option.depth ?? 0) * 14 }} aria-hidden />}
      <Thumb option={option} />
      <span className="catalog-picker__text">
        <span className="catalog-picker__title">{option.title}</span>
        {option.subtitle && <span className="catalog-picker__subtitle">{option.subtitle}</span>}
      </span>
      {option.badge && <span className="catalog-picker__badge">{option.badge}</span>}
      {children}
    </>
  )
}

export function CatalogPicker({
  mode,
  values,
  onChange,
  search,
  resolve,
  placeholder = 'Search…',
  readOnly = false,
  invalid = false,
  maxItems,
}: CatalogPickerProps) {
  const listId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [retry, setRetry] = useState(0)
  const [response, setResponse] = useState<{ key: string; rows: PickerOption[]; error: string | null }>({
    key: '',
    rows: [],
    error: null,
  })
  const [resolved, setResolved] = useState<{ key: string; rows: PickerOption[] }>({ key: '', rows: [] })

  const valuesKey = values.join('\u0000')
  const searchKey = `${query.trim()}\u0000${retry}`
  const full = mode === 'multi' && maxItems !== undefined && values.length >= maxItems

  // Loading is derived: a response only counts once it matches the current query.
  const loading = open && response.key !== searchKey
  const results = response.rows
  const error = response.key === searchKey ? response.error : null

  // Resolve the stored values into rows with image and price.
  useEffect(() => {
    if (values.length === 0) return
    let cancelled = false
    resolve(values)
      .then((rows) => !cancelled && setResolved({ key: valuesKey, rows }))
      .catch(() => !cancelled && setResolved({ key: valuesKey, rows: [] }))

    return () => {
      cancelled = true
    }
    // `values` is represented by valuesKey; `resolve` is expected to be stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valuesKey, resolve])

  // While the lookup is pending, keep showing what we already know instead of raw ids.
  const selected = useMemo<PickerOption[]>(() => {
    if (values.length === 0) return []
    if (resolved.key === valuesKey) return withUnresolved(values, resolved.rows)
    const known = new Map(resolved.rows.map((option) => [option.value, option]))

    return values.map((value) => known.get(value) ?? { value, title: 'Loading…', muted: true })
  }, [values, valuesKey, resolved])

  // Debounced search while the list is open; stale responses are discarded.
  useEffect(() => {
    if (!open) return
    let cancelled = false

    const timer = setTimeout(
      () => {
        search(query.trim())
          .then((rows) => {
            if (cancelled) return
            setResponse({ key: searchKey, rows, error: null })
            setActive(0)
          })
          .catch((err: unknown) => {
            if (cancelled) return
            setResponse({
              key: searchKey,
              rows: [],
              error: err instanceof Error ? err.message : 'Could not load the catalog',
            })
          })
      },
      query ? DEBOUNCE_MS : 0,
    )

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
    // searchKey already encodes query + retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, searchKey, search])

  // Close when clicking elsewhere.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)

    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const choose = useCallback(
    (option: PickerOption) => {
      if (mode === 'single') {
        onChange([option.value])
        setOpen(false)
        setQuery('')
        return
      }
      if (!values.includes(option.value) && full) return
      onChange(toggleValue(values, option.value))
      inputRef.current?.focus()
    },
    [full, mode, onChange, values],
  )

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActive((index) => Math.min(index + 1, Math.max(results.length - 1, 0)))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter' && open && results[active]) {
      event.preventDefault()
      choose(results[active])
    } else if (event.key === 'Escape') {
      setOpen(false)
    } else if (event.key === 'Backspace' && !query && mode === 'multi' && values.length > 0) {
      onChange(values.slice(0, -1))
    }
  }

  const selectedSet = useMemo(() => new Set(values), [values])
  const showSearch = !readOnly && !full && (mode === 'multi' || values.length === 0 || open)

  return (
    <div ref={rootRef} className={`catalog-picker${invalid ? ' catalog-picker--invalid' : ''}`}>
      {selected.length > 0 && (
        <ul className="catalog-picker__selected" aria-label="Selected">
          {selected.map((option, index) => (
            <li key={option.value} className={`catalog-picker__item${option.muted ? ' is-muted' : ''}`}>
              <Row option={option}>
                {!readOnly && (
                  <span className="catalog-picker__actions">
                    {mode === 'multi' && (
                      <>
                        <button
                          type="button"
                          aria-label={`Move ${option.title} up`}
                          disabled={index === 0}
                          onClick={() => onChange(moveValue(values, index, index - 1))}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${option.title} down`}
                          disabled={index === selected.length - 1}
                          onClick={() => onChange(moveValue(values, index, index + 1))}
                        >
                          ↓
                        </button>
                      </>
                    )}
                    {mode === 'single' && (
                      <button type="button" onClick={() => { setOpen(true); setTimeout(() => inputRef.current?.focus(), 0) }}>
                        Change
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove ${option.title}`}
                      onClick={() => onChange(values.filter((value) => value !== option.value))}
                    >
                      ✕
                    </button>
                  </span>
                )}
              </Row>
            </li>
          ))}
        </ul>
      )}

      {showSearch && (
        <div className="catalog-picker__search">
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={open && results[active] ? `${listId}-${active}` : undefined}
            autoComplete="off"
            value={query}
            placeholder={placeholder}
            onChange={(event) => {
              setQuery(event.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
          />

          {open && (
            <ul id={listId} role="listbox" aria-multiselectable={mode === 'multi'} className="catalog-picker__list">
              {loading && results.length === 0 && <li className="catalog-picker__status">Loading…</li>}
              {error && (
                <li className="catalog-picker__status catalog-picker__status--error">
                  {error}{' '}
                  <button type="button" onClick={() => setRetry((count) => count + 1)}>
                    Retry
                  </button>
                </li>
              )}
              {!loading && !error && results.length === 0 && (
                <li className="catalog-picker__status">{query ? 'No matches' : 'Nothing to show yet'}</li>
              )}
              {results.map((option, index) => {
                const isSelected = selectedSet.has(option.value)

                return (
                  <li
                    key={option.value}
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={isSelected}
                    className={[
                      'catalog-picker__option',
                      index === active ? 'is-active' : '',
                      isSelected ? 'is-selected' : '',
                      option.muted ? 'is-muted' : '',
                    ].join(' ')}
                    onMouseEnter={() => setActive(index)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => choose(option)}
                  >
                    <Row option={option}>{isSelected && <span className="catalog-picker__check" aria-hidden>✓</span>}</Row>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

export default CatalogPicker
