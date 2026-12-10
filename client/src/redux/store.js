import { configureStore } from '@reduxjs/toolkit';

import postpropertyReducer from "./slices/propertySlice";
import searchResultsReducer from "./slices/searchSlice";
import filtersReducer from "./slices/filterSlice";
import urlSyncMiddleware from "./middleware/urlSyncMiddleware";

export const store = configureStore({
    reducer: {
        postproperty: postpropertyReducer,
        searchResults: searchResultsReducer,
        filters: filtersReducer,
    },
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().concat(urlSyncMiddleware),
});

export default store;
