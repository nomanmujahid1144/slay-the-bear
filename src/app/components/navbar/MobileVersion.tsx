// src/app/components/navbar/MobileVersion.tsx

'use client'

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import logo from '../../../../public/assets/img/logo/logo.png';
import defaultProfileImage from '../../../../public/assets/img/default/defaultUserMaleTmp.png';
import { menuItems } from './menuItems';
import { SymbolSearchResults } from './SymbolSearchResults';
import { MENU_ITEMS } from './UserDropdown';
import { useSymbolSearch } from '@/app/hooks/useSymbolSearch';
import { useAuthStore } from '@/stores/useAuthStore';
import { toast } from '@/utils/toast';

interface MobileVersionProps {
    isMobileVersion: boolean;
    handleMobileVersion: () => void;
}

export const MobileVersion = ({ isMobileVersion, handleMobileVersion }: MobileVersionProps) => {
    const router = useRouter();
    const { user, isAuthenticated, isLoading, logout } = useAuthStore();
    const [dropdowns, setDropdowns] = useState<Record<string, boolean>>({});
    const { suggestions, isSearching, handleSearch, clearSuggestions } = useSymbolSearch();

    const toggleDropdown = (key: string) => {
        setDropdowns((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    // Every link in the drawer closes it, so the user lands straight on the page
    const closeMenu = () => {
        if (isMobileVersion) handleMobileVersion();
    };

    const handleLogout = async () => {
        try {
            await logout();
            toast.success('Logged out successfully');
        } catch {
            // Error already handled by errorHandler
        } finally {
            closeMenu();
            router.push('/');
        }
    };

    return (
        <>
            <div
                className="mobile-menu-visible mobile-menu"
                style={{ transform: isMobileVersion ? 'translateX(0%)' : '' }}
            >
                <nav className="menu-box">
                    <div className="close-btn" onClick={handleMobileVersion}>
                        <i className="fas fa-times" />
                    </div>
                    <div className="nav-logo">
                        <Link href="/" className="w-fit flex flex-col items-center justify-center" onClick={closeMenu}>
                            <Image src={logo} alt="Logo" width={65} height={70} className="w-auto h-auto" />
                            <p className="font-bold !text-primary">Slay the Bear</p>
                        </Link>
                    </div>
                    <div className="mobile-search">
                        <form action="#" className="relative w-100">
                            <input
                                type="text"
                                onChange={handleSearch}
                                onBlur={() => setTimeout(clearSuggestions, 200)}
                                placeholder="Search symbols . . ."
                            />
                            <button type="submit">
                                <i className="flaticon-search" />
                            </button>
                            <SymbolSearchResults
                                suggestions={suggestions}
                                isSearching={isSearching}
                                onSelect={() => {
                                    clearSuggestions();
                                    closeMenu();
                                }}
                            />
                        </form>
                    </div>

                    {/* Account (the header sign in / profile menu is not shown on mobile) */}
                    {!isLoading && (isAuthenticated && user ? (
                        <div className="pb-4">
                            <div className="user-dropdown-header">
                                <div className="user-dropdown-header-inner">
                                    <Image
                                        className="user-dropdown-header-avatar"
                                        src={user.picture || defaultProfileImage}
                                        alt={`${user.firstName} ${user.lastName}`}
                                        width={36}
                                        height={36}
                                    />
                                    <div className="user-dropdown-header-info">
                                        <p className="user-dropdown-fullname">
                                            {user.firstName} {user.lastName}
                                        </p>
                                        <p className="user-dropdown-email">
                                            {user.email}
                                        </p>
                                    </div>
                                </div>
                                <span className={`user-dropdown-badge ${user.plan === 'premium' ? 'premium' : 'free'}`}>
                                    <FontAwesomeIcon
                                        icon={['fas', user.plan === 'premium' ? 'crown' : 'user']}
                                        size="xs"
                                    />
                                    {user.plan.charAt(0).toUpperCase() + user.plan.slice(1)} Plan
                                </span>
                            </div>
                            <ul className="user-dropdown-menu">
                                {MENU_ITEMS.map((item) => (
                                    <li key={item.label}>
                                        <Link href={item.href} onClick={closeMenu} className="user-dropdown-item">
                                            <FontAwesomeIcon
                                                icon={['fas', item.icon]}
                                                className="user-dropdown-item-icon"
                                                fixedWidth
                                            />
                                            {item.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                            <div className="user-dropdown-footer">
                                <button onClick={handleLogout} className="user-dropdown-signout">
                                    <FontAwesomeIcon
                                        icon={['fas', 'arrow-right-from-bracket']}
                                        className="user-dropdown-item-icon"
                                        fixedWidth
                                    />
                                    Sign out
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex gap-2 pb-6 pl-[25px] pr-5">
                            <Link href="/login" className="btn btn-two flex-1 text-center" onClick={closeMenu}>
                                Sign In
                            </Link>
                            <Link href="/register" className="btn btn-two flex-1 text-center" onClick={closeMenu}>
                                Sign Up
                            </Link>
                        </div>
                    ))}

                    <div className="menu-outer">
                        <ul className="navigation">
                            {menuItems.map((item, index) => (
                                <li
                                    key={index}
                                    className={`${item.subMenu.length > 0 ? 'menu-item-has-children' : ''} ${dropdowns[`${index}`] ? 'active' : ''}`}
                                >
                                    <Link href={item.navLink} onClick={closeMenu}>{item.navbarName}</Link>
                                    {item.subMenu.length > 0 && (
                                        <>
                                            <ul
                                                className="sub-menu"
                                                style={{ display: dropdowns[`${index}`] ? 'block' : 'none' }}
                                            >
                                                {item.subMenu.map((subItem, subIndex) => {
                                                    const subKey = `${index}-${subIndex}`;
                                                    const hasChildren = !!subItem.subMenu && subItem.subMenu.length > 0;
                                                    return (
                                                        <li
                                                            key={subIndex}
                                                            className={`${hasChildren ? 'menu-item-has-children' : ''} ${dropdowns[subKey] ? 'active' : ''}`}
                                                        >
                                                            <Link href={subItem.navLink} onClick={closeMenu}>
                                                                {subItem.navbarName}
                                                            </Link>
                                                            {hasChildren && (
                                                                <>
                                                                    <ul
                                                                        className="sub-menu"
                                                                        style={{ display: dropdowns[subKey] ? 'block' : 'none' }}
                                                                    >
                                                                        {subItem.subMenu!.map((subSubItem, subSubIndex) => (
                                                                            <li key={subSubIndex}>
                                                                                <Link href={subSubItem.navLink} onClick={closeMenu}>
                                                                                    {subSubItem.navbarName}
                                                                                </Link>
                                                                            </li>
                                                                        ))}
                                                                    </ul>
                                                                    <div
                                                                        className="dropdown-btn"
                                                                        onClick={() => toggleDropdown(subKey)}
                                                                    >
                                                                        <span className="fas fa-angle-down" />
                                                                    </div>
                                                                </>
                                                            )}
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                            <div
                                                className="dropdown-btn"
                                                onClick={() => toggleDropdown(`${index}`)}
                                            >
                                                <span className="fas fa-angle-down" />
                                            </div>
                                        </>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                </nav>
            </div>
            <div className="menu-backdrop" />
        </>
    );
};