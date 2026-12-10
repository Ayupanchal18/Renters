import { useState, useEffect } from "react";
import { Heart, MapPin, Bed, Bath, Home, Phone, MessageCircle, Sparkles, BadgeCheck, Flame, Clock, Calendar, Share2, Globe } from "lucide-react";
import { Button } from "../ui/button";
import { useNavigate } from "react-router-dom";
import VerifiedBadge from "../common/VerifiedBadge";
import { PropertyImage } from "../ui/lazy-image";
import { useNavigationStateContext } from "../ui/navigation-state-provider";
import wishlistService from "../../api/wishlistService";
import { isAuthenticated } from "../../utils/auth";
import { useMessages } from "../../hooks/useMessages";
import { getRelativeTimeString } from "@shared/utils/time";
import { cn } from "../../lib/utils";

export function PropertyCard({
    property,
    viewMode,
    initialSaved = false,
    onWishlistChange,
    priority = false,
    isHighlighted = false,
    isActive = false,
    onMouseEnter,
    onMouseLeave
}) {
    const navigate = useNavigate();
    const { navigateWithState } = useNavigationStateContext();
    const { createConversation } = useMessages();

    // Fix typo in data if present
    const cleanTitle = property.title?.replace(/emploees/gi, 'employees') || property.title;

    // Calculate badges
    const isNew = property.createdAt && (new Date() - new Date(property.createdAt)) < (7 * 24 * 60 * 60 * 1000);
    const isHot = property.views > 50;

    const [isSaved, setIsSaved] = useState(initialSaved);
    const [isLoading, setIsLoading] = useState(false);
    const [isCreatingConversation, setIsCreatingConversation] = useState(false);

    // Sync with initialSaved prop when it changes
    useEffect(() => {
        setIsSaved(initialSaved);
    }, [initialSaved]);

    const handleClick = (slug) => {
        // Navigate to correct route based on listing type
        const route = property.listingType === 'buy'
            ? `/buy/${slug}`
            : `/rent/${slug}`;

        navigateWithState(route, {
            saveViewState: {
                fromListings: true,
                propertyId: property._id,
                timestamp: Date.now()
            }
        });
    };

    const handleToggleFavorite = async (e) => {
        e.stopPropagation();

        if (!isAuthenticated()) {
            navigate('/login');
            return;
        }

        if (isLoading) return;

        setIsLoading(true);
        try {
            const result = await wishlistService.toggleWishlist(property._id, isSaved);
            setIsSaved(result.isFavorited);
            onWishlistChange?.(property._id, result.isFavorited);
        } catch (error) {
            console.error('Failed to toggle favorite:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const formatPrice = (price) => {
        if (!price) return '₹0';

        // For large prices (buy properties), use compact format
        if (price >= 10000000) {
            return `₹${(price / 10000000).toFixed(2)} Cr`;
        } else if (price >= 100000) {
            return `₹${(price / 100000).toFixed(2)} L`;
        }

        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(price);
    };

    // Get the appropriate price based on listing type
    const getPrice = () => {
        if (property.listingType === 'buy') {
            return property.sellingPrice;
        }
        return property.monthlyRent;
    };

    // Get price suffix based on listing type
    const getPriceSuffix = () => {
        return property.listingType === 'buy' ? '' : '/mo';
    };

    // Get owner phone number
    const getOwnerPhone = () => {
        return property.ownerPhone || property.contactPhone || property.phone || property.owner?.phone || '+91 9876543210';
    };

    // Handle share button click - copies link to clipboard
    const handleShare = (e) => {
        e.stopPropagation();
        const route = property.listingType === 'buy'
            ? `/buy/${property.slug}`
            : `/rent/${property.slug}`;
        const shareUrl = `${window.location.origin}${route}`;

        if (navigator.share) {
            navigator.share({
                title: cleanTitle,
                text: `Check out this property: ${cleanTitle}`,
                url: shareUrl
            }).catch(err => {
                if (err.name !== 'AbortError') {
                    copyToClipboard(shareUrl);
                }
            });
        } else {
            copyToClipboard(shareUrl);
        }
    };

    const copyToClipboard = (url) => {
        navigator.clipboard.writeText(url).then(() => {
            import("../../utils/toastNotifications").then(({ showSuccessToast }) => {
                showSuccessToast("Property link copied to clipboard!");
            });
        }).catch(err => {
            console.error("Failed to copy link:", err);
        });
    };

    // Handle call button click - opens dial pad
    const handleCall = (e) => {
        e.stopPropagation();
        const phone = getOwnerPhone().replace(/\s+/g, '');
        window.location.href = `tel:${phone}`;
    };

    // Handle message button click - create conversation and navigate to messages
    const handleMessage = async (e) => {
        e.stopPropagation();
        if (!isAuthenticated()) {
            navigate('/login');
            return;
        }

        const ownerId = property?.ownerId || property?.owner?._id || property?.owner;
        if (!ownerId || !property?._id) return;

        // Don't message yourself
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        if (currentUser._id === ownerId || currentUser.id === ownerId) return;

        setIsCreatingConversation(true);
        try {
            const result = await createConversation(ownerId, property._id);
            if (result.success) {
                const conversationId = result.data?._id || result.data?.id;
                navigate('/messages', { state: { conversationId } });
            }
        } catch (error) {
            console.error('Error creating conversation:', error);
        } finally {
            setIsCreatingConversation(false);
        }
    };

    // Capitalize first letter
    const capitalizeFirst = (str) => {
        if (!str) return 'Room';
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    };

    // Helper function to split comma-separated amenities into an array of clean strings
    const getNormalizedAmenities = (amenities) => {
        if (!amenities) return [];
        if (Array.isArray(amenities)) {
            return amenities
                .flatMap(item => typeof item === 'string' ? item.split(',') : item)
                .map(item => typeof item === 'string' ? item.trim() : item)
                .filter(Boolean);
        }
        if (typeof amenities === 'string') {
            return amenities.split(',').map(s => s.trim()).filter(Boolean);
        }
        return [];
    };

    const formattedAmenities = getNormalizedAmenities(property.amenities);

    /* ------------------------- LIST VIEW ------------------------- */
    if (viewMode === "list") {
        return (
            <article
                className={cn(
                    "group relative bg-card border border-border rounded-2xl overflow-hidden transition-all duration-200 hover:shadow-lg hover:border-primary/30 cursor-pointer hover-pop",
                    isHighlighted && "ring-2 ring-primary/50 shadow-rt-glow scale-[1.01] z-10",
                    isActive && "ring-2 ring-primary border-l-4 border-primary z-10"
                )}
                onClick={() => handleClick(property.slug)}
                onMouseEnter={onMouseEnter}
                onMouseLeave={onMouseLeave}
                role="link"
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === "Enter") handleClick(property.slug);
                }}
            >
                <div className="flex flex-col sm:flex-row">
                    {/* Image Section */}
                    <div className="relative w-full sm:w-48 md:w-56 lg:w-60 h-48 sm:h-52 md:h-56 flex-shrink-0 overflow-hidden bg-muted">
                        <PropertyImage
                            property={property}
                            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                            priority={priority}
                        />

                        {/* Badges */}
                        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                            {property.verified && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-500/90 backdrop-blur-sm text-white text-[10px] font-semibold rounded-full">
                                    <BadgeCheck className="w-3 h-3" />
                                    Verified
                                </span>
                            )}
                            {property.featured && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-500/90 backdrop-blur-sm text-white text-[10px] font-semibold rounded-full">
                                    <Sparkles className="w-3 h-3" />
                                    Featured
                                </span>
                            )}
                        </div>

                        {/* New/Hot Badges (Right side) */}
                        <div className="absolute top-2.5 right-2.5 flex flex-wrap justify-end gap-1.5 pointer-events-none">
                            {isHot && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-rose-500/90 backdrop-blur-sm text-white text-[10px] font-semibold rounded-full shadow-sm animate-pulse">
                                    <Flame className="w-3 h-3" />
                                    Hot
                                </span>
                            )}
                            {isNew && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-violet-500/90 backdrop-blur-sm text-white text-[10px] font-semibold rounded-full shadow-sm">
                                    <Clock className="w-3 h-3" />
                                    New
                                </span>
                            )}
                        </div>

                        {/* Virtual Tour badge - bottom left of image */}
                        {property.virtualTour?.type && property.virtualTour.type !== "none" && (
                            <div className="absolute bottom-2.5 left-2.5 pointer-events-none">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-600/90 backdrop-blur-sm text-white text-[10px] font-semibold rounded-full">
                                    <Globe className="w-2.5 h-2.5" />
                                    {property.virtualTour.type === "matterport" ? "3D Tour" :
                                        property.virtualTour.type === "panorama" ? "360° View" : "Video Tour"}
                                </span>
                            </div>
                        )}

                        {/* Mobile: Price overlay on image */}
                        <div className="sm:hidden absolute bottom-2.5 right-2.5 bg-white/95 dark:bg-card/95 backdrop-blur-sm px-3 py-1.5 rounded-xl shadow-lg flex items-center gap-1">
                            <span className="text-lg font-bold text-primary">{formatPrice(getPrice())}</span>
                            {(property.ownerId?.isVerified || property.owner?.isVerified) && (
                                <VerifiedBadge size="sm" />
                            )}
                            <span className="text-[10px] text-muted-foreground ml-0.5">{getPriceSuffix()}</span>
                        </div>
                    </div>

                    {/* Content Section */}
                    <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between min-w-0">
                        {/* Top: Title, Location, Price */}
                        <div>
                            {/* Title & Price Row */}
                            <div className="flex items-start justify-between gap-3 mb-2">
                                <h3 className="font-semibold text-base text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                                    {cleanTitle}
                                </h3>
                                {/* Desktop: Price */}
                                <div className="hidden sm:flex flex-col items-end flex-shrink-0">
                                    <div className="flex items-center gap-1">
                                        <span className="text-xl font-bold text-primary">{formatPrice(getPrice())}</span>
                                        {(property.ownerId?.isVerified || property.owner?.isVerified) && (
                                            <VerifiedBadge size="sm" />
                                        )}
                                    </div>
                                    <span className="text-xs text-muted-foreground">{getPriceSuffix()}</span>
                                </div>
                            </div>

                            {/* Location */}
                            <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-2">
                                <MapPin className="w-4 h-4 text-primary/60 flex-shrink-0" />
                                <span className="line-clamp-1">{property.address || `${property.city}, ${property.state}`}</span>
                            </div>

                            {/* Listed Date */}
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-3">
                                <Calendar className="w-3.5 h-3.5 text-primary/60 flex-shrink-0" />
                                <span>{getRelativeTimeString(property.createdAt)}</span>
                            </div>

                            {/* Stats row */}
                            <div className="flex items-center gap-3 text-xs text-muted-foreground mb-2.5 select-none">
                                <div className="flex items-center gap-1.5">
                                    <BedDouble className="w-4 h-4 text-primary/70 flex-shrink-0" />
                                    <span className="font-medium text-foreground">{property.bedrooms}</span>
                                    <span>{property.bedrooms === 1 ? 'Bed' : 'Beds'}</span>
                                </div>
                                <div className="w-px h-3.5 bg-border flex-shrink-0" />
                                <div className="flex items-center gap-1.5">
                                    <Bath className="w-4 h-4 text-primary/70 flex-shrink-0" />
                                    <span className="font-medium text-foreground">{property.bathrooms}</span>
                                    <span>{property.bathrooms === 1 ? 'Bath' : 'Baths'}</span>
                                </div>
                                <div className="w-px h-3.5 bg-border flex-shrink-0" />
                                <div className="flex items-center gap-1.5 min-w-0">
                                    <DoorOpen className="w-4 h-4 text-primary/70 flex-shrink-0" />
                                    <span className="font-medium text-foreground truncate max-w-[140px]">
                                        {capitalizeFirst(property.roomType || property.propertyType)}
                                    </span>
                                </div>
                            </div>

                            {/* Amenities */}
                            {formattedAmenities.length > 0 && (
                                <div className="flex items-center flex-wrap gap-1.5 mb-3">
                                    {formattedAmenities.slice(0, 4).map((amenity) => (
                                        <span key={amenity} className="text-xs bg-muted text-muted-foreground px-2.5 py-1 rounded-lg">
                                            {amenity}
                                        </span>
                                    ))}
                                    {formattedAmenities.length > 4 && (
                                        <span className="text-xs text-primary font-medium">+{formattedAmenities.length - 4} more</span>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Bottom: Actions Row */}
                        <div className="flex items-center justify-between gap-3 pt-3 border-t border-border">
                            <button
                                onClick={handleToggleFavorite}
                                disabled={isLoading}
                                className={`h-9 w-9 rounded-xl flex items-center justify-center transition-all border ${isSaved
                                    ? "text-rose-500 bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800"
                                    : "text-muted-foreground hover:text-foreground border-border hover:border-primary/30 hover:bg-muted"
                                    }`}
                                aria-label={isSaved ? "Remove from favorites" : "Add to favorites"}
                            >
                                <Heart className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
                            </button>

                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-9 px-4 text-xs rounded-xl border-border hover:bg-muted hover:border-primary/30 hidden sm:flex"
                                    onClick={handleCall}
                                >
                                    <Phone className="w-3.5 h-3.5 mr-1.5" />
                                    Call
                                </Button>
                                <Button
                                    size="sm"
                                    className="h-9 px-5 text-xs bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl gap-1.5"
                                    onClick={handleMessage}
                                    disabled={isCreatingConversation}
                                >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    {isCreatingConversation ? 'Starting...' : 'Message'}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </article>
        );
    }

    /* ------------------------- GRID VIEW ------------------------- */
    return (
        <article
            className={cn(
                "group h-full flex flex-col bg-card border border-border rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 hover:border-primary/20 hover:-translate-y-1 cursor-pointer hover-pop",
                isHighlighted && "ring-2 ring-primary/50 shadow-rt-glow scale-[1.01] z-10",
                isActive && "ring-2 ring-primary border-l-4 border-primary z-10"
            )}
            onClick={() => handleClick(property.slug)}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            role="link"
            tabIndex={0}
            onKeyDown={(e) => {
                if (e.key === "Enter") handleClick(property.slug);
            }}
        >
            {/* Image Section */}
            <div className="relative h-48 sm:h-52 overflow-hidden bg-muted">
                <PropertyImage
                    property={property}
                    className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-110"
                    priority={priority}
                />

                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-300" />

                {/* Badges */}
                <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                    {property.verified && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-500/90 backdrop-blur-sm text-white text-xs font-semibold rounded-full">
                            <BadgeCheck className="w-3 h-3" />
                            Verified
                        </span>
                    )}
                    {property.featured && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-amber-500/90 backdrop-blur-sm text-white text-xs font-semibold rounded-full">
                            <Sparkles className="w-3 h-3" />
                            Featured
                        </span>
                    )}
                </div>

                {/* New/Hot Badges (Left below standard badges) */}
                <div className="absolute top-10 left-3 flex flex-col gap-2 pointer-events-none">
                    {isHot && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-rose-500/90 backdrop-blur-sm text-white text-xs font-semibold rounded-full shadow-sm animate-pulse w-fit">
                            <Flame className="w-3 h-3" />
                            Hot
                        </span>
                    )}
                    {isNew && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-violet-500/90 backdrop-blur-sm text-white text-xs font-semibold rounded-full shadow-sm w-fit">
                            <Clock className="w-3 h-3" />
                            New
                        </span>
                    )}
                </div>

                {/* Virtual Tour badge */}
                {property.virtualTour?.type && property.virtualTour.type !== "none" && (
                    <div className="absolute bottom-3 left-3 pointer-events-none">
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-600/90 backdrop-blur-sm text-white text-xs font-semibold rounded-full">
                            <Globe className="w-3 h-3" />
                            {property.virtualTour.type === "matterport" ? "3D Tour" :
                                property.virtualTour.type === "panorama" ? "360° View" : "Video Tour"}
                        </span>
                    </div>
                )}

                {/* Save Button */}
                <button
                    onClick={handleToggleFavorite}
                    disabled={isLoading}
                    className={`absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 dark:bg-card/90 backdrop-blur-sm flex items-center justify-center shadow-md border border-white/20 transition-all ${isLoading ? 'opacity-50' : 'hover:scale-110 hover:bg-white dark:hover:bg-card'
                        } ${isSaved ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800' : ''}`}
                    aria-label={isSaved ? "Remove from favorites" : "Add to favorites"}
                >
                    <Heart className={`w-4 h-4 transition-colors ${isSaved ? "fill-rose-500 text-rose-500" : "text-muted-foreground"}`} />
                </button>

                {/* Price Tag */}
                <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                    <div className="bg-white/95 dark:bg-card/95 backdrop-blur-sm px-3 py-2 rounded-xl shadow-lg flex items-center gap-1.5">
                        <span className="text-xl font-bold text-primary">{formatPrice(getPrice())}</span>
                        {(property.ownerId?.isVerified || property.owner?.isVerified) && (
                            <VerifiedBadge size="sm" />
                        )}
                        <span className="text-xs text-muted-foreground">{getPriceSuffix()}</span>
                    </div>
                </div>
            </div>

            {/* Content Section */}
            <div className="flex-1 flex flex-col p-4">
                {/* Title & Location */}
                <div className="mb-3">
                    <h3 className="font-semibold text-foreground text-sm leading-snug line-clamp-2 mb-1.5 group-hover:text-primary transition-colors">
                        {cleanTitle}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                        <MapPin className="w-3.5 h-3.5 text-primary/70 flex-shrink-0" />
                        <span className="line-clamp-1">{property.address}</span>
                    </div>
                    {/* Listed Date */}
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground/80">
                        <Calendar className="w-3 h-3 text-primary/50 flex-shrink-0" />
                        <span>{getRelativeTimeString(property.createdAt)}</span>
                    </div>
                </div>

                {/* Property Stats */}
                <div className="flex items-center justify-between py-3 border-y border-border mb-3">
                    <div className="flex items-center gap-1.5 text-xs">
                        <Bed className="w-4 h-4 text-primary/70" />
                        <span className="font-medium text-foreground">{property.bedrooms}</span>
                        <span className="text-muted-foreground">Beds</span>
                    </div>
                    <div className="w-px h-4 bg-border" />
                    <div className="flex items-center gap-1.5 text-xs">
                        <Bath className="w-4 h-4 text-primary/70" />
                        <span className="font-medium text-foreground">{property.bathrooms}</span>
                        <span className="text-muted-foreground">Baths</span>
                    </div>
                    <div className="w-px h-4 bg-border" />
                    <div className="flex items-center gap-1.5 text-xs">
                        <Home className="w-4 h-4 text-primary/70" />
                        <span className="font-medium text-foreground truncate max-w-[60px]">{capitalizeFirst(property.roomType || property.propertyType)}</span>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 mt-auto">
                    <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 h-9 text-xs rounded-xl border-border hover:bg-muted hover:border-primary/30"
                        onClick={handleCall}
                    >
                        <Phone className="w-3.5 h-3.5 mr-1.5" />
                        Call
                    </Button>
                    <Button
                        size="sm"
                        className="flex-1 h-9 text-xs bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
                        onClick={handleMessage}
                        disabled={isCreatingConversation}
                    >
                        <MessageCircle className="w-3.5 h-3.5 mr-1.5" />
                        {isCreatingConversation ? 'Starting...' : 'Message'}
                    </Button>
                    <Button
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 rounded-xl border-border hover:bg-muted hover:border-primary/30 text-muted-foreground hover:text-foreground flex-shrink-0"
                        onClick={handleShare}
                        title="Share property"
                    >
                        <Share2 className="w-4 h-4" />
                    </Button>
                </div>
            </div>
        </article>
    );
}
