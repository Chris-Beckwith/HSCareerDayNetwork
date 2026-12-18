import { useCallback, useEffect, useState } from "react"
import { useAppDispatch } from "../store/configureStore"
import { debounce, InputAdornment, TextField, useMediaQuery, useTheme } from "@mui/material"
import { DEFAULT_FONT_SIZE } from "../util/constants"
import { Search } from "@mui/icons-material"

interface Props<T> {
    label?: string
    stateSearchTerm: string | undefined
    setParams: (payload: T) => {
        payload: T
        type: string
    }
    isSmall?: boolean
}

type SearchParams = {
    searchTerm: string
}

/**
 * Search Field
 */
export default function AppTextSearch({ label, stateSearchTerm, setParams, isSmall }: Props<SearchParams>) {
    const dispatch = useAppDispatch()
    const [searchTerm, setSearchTerm] = useState(stateSearchTerm)
    const theme = useTheme()
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
    const isTablet = useMediaQuery(theme.breakpoints.down('md'))
    
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const debouncedSearch = useCallback(
        debounce((event: any) => {
            dispatch(setParams({searchTerm: event.target.value}))
        }, 1000), [dispatch]
    )

    useEffect(() => {
        setSearchTerm(stateSearchTerm)
    }, [stateSearchTerm])

    return (
        <TextField
            label={label}
            variant='outlined'
            fullWidth
            value={searchTerm || ''}
            size={isTablet || isSmall ? "small" : "medium"}
            sx={{
                height: '100%',
                '& .MuiInputBase-input': {
                    fontSize: DEFAULT_FONT_SIZE
                },
                ...((isMobile || isTablet) && {
                    '& .MuiInputLabel-root': {
                        transform: 'translate(14px, 7px) scale(1)',
                    },
                    '& .MuiInputLabel-shrink': {
                        transform: 'translate(14px, -10px) scale(0.75)',
                    },
                })
            }}
            onChange={(event: any) => {
                setSearchTerm(event.target.value)
                debouncedSearch(event)
            }}
            InputProps={{
                startAdornment: (isSmall &&
                    <InputAdornment position="start">
                        <Search />
                    </InputAdornment>
                )
            }}
        />
    )
}