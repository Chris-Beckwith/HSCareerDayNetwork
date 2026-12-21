import { createAsyncThunk, createSlice } from "@reduxjs/toolkit"
import agent from "../../app/api/agent"
import { MetaData } from "../../app/models/pagination"
import { School, SchoolParams } from "../../app/models/school"
import { RootState } from "../../app/store/configureStore"

interface SchoolPickerState {
    schools: School[]
    schoolsLoaded: boolean
    status: string
    hasMore: boolean

    schoolParams: SchoolParams
    metaData: MetaData | null
}

const initialState: SchoolPickerState = {
    schools: [],
    schoolsLoaded: false,
    status: 'idle',
    hasMore: false,

    schoolParams: {
        pageNumber: 1,
        pageSize: 10,
    },
    metaData: null
}

function getAxiosParams(schoolParams: SchoolParams) {
    const params = new URLSearchParams()
    params.append('pageNumber', schoolParams.pageNumber.toString())
    params.append('pageSize', schoolParams.pageSize.toString())
    return params
}

export const fetchSchoolPickerPageAsync = createAsyncThunk<School[], void, {state: RootState}>(
    'schools/fetchSchoolPickerPageAsync',
    async(_, thunkAPI) => {
        const params = getAxiosParams(thunkAPI.getState().schoolPicker.schoolParams)
        try {
            const response = await agent.School.list(params)
            thunkAPI.dispatch(setMetaData(response.metaData))
            return response.items
        } catch (error: any) {
            return thunkAPI.rejectWithValue({error: error.data})
        }
    }
)

export const schoolPickerSlice = createSlice({
    name: 'schoolPicker',
    initialState,
    reducers: {
        clearSchools: (state) => {
            state.schools = []
            state.schoolsLoaded = false
        },
        setSchoolPickerParams: (state, action) => {
            state.schoolsLoaded = false
            state.schoolParams = {...state.schoolParams, ...action.payload}
        },
        setSchoolPickerSearchTerm: (state, action) => {
            state.schools = []
            state.schoolParams.pageNumber = 1
            state.schoolsLoaded = false
            state.schoolParams = {...state.schoolParams, ...action.payload}
        },
        setMetaData: (state, action) => {
            state.metaData = action.payload
        },
        resetPicker: (state) => {
            Object.assign(state, initialState)
        }
    },
    extraReducers: (builder => {
        builder.addCase(fetchSchoolPickerPageAsync.pending, (state) => {
            state.status = 'pendingFetchSchoolPicker'
        }),
        builder.addCase(fetchSchoolPickerPageAsync.fulfilled, (state, action) => {
            const existingIds = new Set(state.schools.map(s => s.id))
            const newSchools = action.payload.filter(s => !existingIds.has(s.id))
            state.schools.push(...newSchools)
            state.schoolsLoaded = true
            state.status = 'idle'
            state.hasMore = action.payload.length === state.schoolParams.pageSize
        }),
        builder.addCase(fetchSchoolPickerPageAsync.rejected, (state, action) => {
            console.log("Rejected: ", action.payload)
            state.status = 'idle'
        })
    })
})

export const {clearSchools, setSchoolPickerParams, setSchoolPickerSearchTerm,
    setMetaData, resetPicker} = schoolPickerSlice.actions