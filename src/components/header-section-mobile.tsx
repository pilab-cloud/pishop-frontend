'use client'

import { Button } from '@/components/ui/button'
import type { CategoryTreeNode } from '@/lib/client/types'
import { cn } from '@/lib/utils'
import { Header, Media } from '@/payload-types'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import Link from 'next/link'
import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { FaBars, FaSearch, FaTimes } from 'react-icons/fa'
import { TfiHeart, TfiReload } from 'react-icons/tfi'
import { CMSLink } from './Link'
import { HeaderSearchForm } from './header-search-form'

// Dynamically import heavy components to reduce initial bundle size
const AuthPopover = dynamic(
  () => import('./auth/auth-section-top').then((mod) => ({ default: mod.AuthSectionTop })),
  {
    ssr: false,
    loading: () => <div className="w-30 h-6 bg-muted animate-pulse rounded-sm" />,
  },
)

const CartIcon = dynamic(() => import('./cart-icon').then((mod) => ({ default: mod.CartIcon })), {
  ssr: false,
  loading: () => <div className="w-4 h-4 animate-pulse rounded-sm" />,
})

interface HeaderSectionMobileProps {
  headerData: Header
  categories: any[]
  collections: any[]
  logo: Media
  navItems: any[]
  categoryTree: CategoryTreeNode[]
}

export const HeaderSectionMobile = ({
  headerData,
  categories,
  collections,
  logo,
  navItems,
  categoryTree,
}: HeaderSectionMobileProps) => {
  const { t } = useTranslation('layout')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)

  // Close mobile menu on ESC key press
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isMobileMenuOpen) setIsMobileMenuOpen(false)
        if (isSearchOpen) setIsSearchOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isMobileMenuOpen, isSearchOpen])

  return (
    <>
      {/* Mobile Header */}
      <div
        id="mobile-header"
        className="sm:hidden w-full flex flex-row justify-between items-center"
      >
        <div className="flex items-center gap-6 flex-shrink-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="text-white hover:bg-dana-gray"
          >
            {isMobileMenuOpen ? <FaTimes /> : <FaBars />}
          </Button>
          <div className="font-medium uppercase">
            {logo && <Image src={logo.url!} alt="Logo" width={100} height={100} priority />}
          </div>
        </div>

        <div className="flex items-center gap-4 flex-shrink-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            className="text-white hover:bg-dana-gray"
          >
            <FaSearch />
          </Button>
          <AuthPopover compact />
          <CartIcon variant="mobile" />
        </div>
      </div>

      {/* Mobile Search */}
      {isSearchOpen && (
        <div className="sm:hidden px-5 pb-4" onClick={(e) => e.stopPropagation()}>
          <div className="flex flex-row rounded-full bg-white border border-dana-gray text-foreground w-full">
            <HeaderSearchForm
              categories={categories}
              selectClassName="bg-transparent flex-shrink ml-4 focus:outline-none text-sm min-w-0"
              inputClassName="focus:outline-none px-4 py-2 flex-1 rounded-full text-sm"
              buttonClassName="focus:outline-none px-4 py-2 flex-shrink-0"
            />
          </div>
        </div>
      )}

      {/* Mobile Menu Drawer */}
      {isMobileMenuOpen && (
        <>
          {/* Backdrop */}
          <div
            className="sm:hidden fixed inset-0 z-40 bg-black/50"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div
            className={cn(
              'sm:hidden fixed left-0 top-0 z-50 h-full w-80 max-w-[85vw] bg-white shadow-popover transform transition-all duration-300 ease-in-out',
              isMobileMenuOpen
                ? 'translate-x-0 opacity-100'
                : '-translate-x-full opacity-0 pointer-events-none',
            )}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between p-4 bg-dana-dark text-white">
              <h2 className="text-lg font-bold uppercase tracking-wider">Menu</h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-dana-on-dark hover:text-white hover:bg-dana-dark"
              >
                <FaTimes />
              </Button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto h-full pb-20">
              <ul className="flex flex-col w-full">
                {/* Dynamic Categories from the storefront API */}
                {categoryTree.map((node) => (
                  <MobileCategoryNode
                    key={node.category.id}
                    node={node}
                    onNavigate={() => setIsMobileMenuOpen(false)}
                  />
                ))}

                {/* Dynamic Collections from Payload */}
                <li className="border-b border-border">
                  <MobileAccordionItem title={t('header.collections')}>
                    <ul className="py-1">
                      {collections?.map((collection) => (
                        <li key={collection?.id}>
                          <Link
                            href={`/collections/${collection.collection}`}
                            className="block py-2 text-muted-foreground hover:text-primary pl-4 border-b border-border"
                            onClick={() => setIsMobileMenuOpen(false)}
                          >
                            {collection.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </MobileAccordionItem>
                </li>

                {/* Dynamic Nav Items */}
                {navItems.map(({ link }, i) => (
                  <li key={i} className="border-b border-border block py-3 px-4">
                    <CMSLink
                      className="text-foreground hover:text-primary font-medium uppercase text-[13px]"
                      {...link}
                      appearance="inline"
                      onClick={() => setIsMobileMenuOpen(false)}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}
    </>
  )
}

// Recursive category entry for the mobile drawer, driven by the storefront
// category tree instead of hardcoded demo items.
const MobileCategoryNode = ({
  node,
  depth = 0,
  onNavigate,
}: {
  node: CategoryTreeNode
  depth?: number
  onNavigate: () => void
}) => {
  const { category, children } = node
  const hasChildren = Boolean(children && children.length > 0)
  const paddingLeft = depth === 0 ? 'pl-4' : 'pl-8'

  if (!hasChildren) {
    return (
      <li className="border-b border-border last:border-b-0">
        <Link
          href={`/collections/${category.slug}`}
          onClick={onNavigate}
          className={`block py-2 text-muted-foreground hover:text-primary ${paddingLeft}`}
        >
          {category.name}
        </Link>
      </li>
    )
  }

  return (
    <li className="border-b border-border">
      <MobileAccordionItem title={category.name}>
        <ul className="py-1">
          <li>
            <Link
              href={`/collections/${category.slug}`}
              onClick={onNavigate}
              className={`block py-2 text-muted-foreground hover:text-primary ${paddingLeft} border-b border-border`}
            >
              All {category.name}
            </Link>
          </li>
          {children!.map((child) => (
            <MobileCategoryNode
              key={child.category.id}
              node={child}
              depth={depth + 1}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      </MobileAccordionItem>
    </li>
  )
}

// Local helper component for accordion behavior
const MobileAccordionItem = ({
  title,
  children,
  isSubLevel = false,
}: {
  title: string
  children: React.ReactNode
  isSubLevel?: boolean
}) => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="w-full">
      <button
        className={`w-full flex justify-between items-center py-3 text-foreground transition-colors ${isSubLevel ? 'pl-4 pr-4 font-normal' : 'px-4 font-medium uppercase text-[13px]'}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        {title}
        <span className="text-lg leading-none font-light text-muted-foreground">
          {isOpen ? '-' : '+'}
        </span>
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}
      >
        <div className="bg-muted/50">{children}</div>
      </div>
    </div>
  )
}
