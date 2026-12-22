import { createAsyncThunk, createSlice } from "@reduxjs/toolkit"
import agent from "../../app/api/agent"
import { CareerEvent, EventParamsPageOnly } from "../../app/models/event"
import { MetaData } from "../../app/models/pagination"
import { RootState } from "../../app/store/configureStore"

interface CareerEventPickerState {
    careerEvents: CareerEvent[]
    careerEventsLoaded: boolean
    status: string
    hasMore: boolean

    eventParams: EventParamsPageOnly
    metaData: MetaData | null
}

const initialState: CareerEventPickerState = {
    careerEvents: [],
    careerEventsLoaded: false,
    status: 'idle',
    hasMore: false,

    eventParams: {
        pageNumber: 1,
        pageSize: 10,
    },
    metaData: null
}

function getAxiosParams(eventParams: EventParamsPageOnly) {
    const params = new URLSearchParams()
    params.append('pageNumber', eventParams.pageNumber.toString())
    params.append('pageSize', eventParams.pageSize.toString())
    return params
}

export const fetchCareerEventPickerPageAsync = createAsyncThunk<CareerEvent[], void, {state: RootState}>(
    'careerEvent/fetchCareerEventPickerPageAsync',
    async(_, thunkAPI) => {
        const params = getAxiosParams(thunkAPI.getState().careerEventPicker.eventParams)
        try {
            const response = await agent.Event.list(params)
            thunkAPI.dispatch(setMetaData(response.metaData))
            return response.items
        } catch (error: any) {
            return thunkAPI.rejectWithValue({error: error.data})
        }
    }
)

export const careerEventPickerSlice = createSlice({
    name: 'careerEventPicker',
    initialState,
    reducers: {
        clearCareerEvents: (state) => {
            state.careerEvents = []
            state.careerEventsLoaded = false
        },
        setCareerEventPickerParams: (state, action) => {
            state.careerEventsLoaded = false
            state.eventParams = {...state.eventParams, ...action.payload}
        },
        setCareerEventPickerSearchTerm: (state, action) => {
            state.careerEvents = []
            state.eventParams.pageNumber = 1
            state.careerEventsLoaded = false
            state.eventParams = {...state.eventParams, ...action.payload}
        },
        setMetaData: (state, action) => {
            state.metaData = action.payload
        },
        resetPicker: (state) => {
            Object.assign(state, initialState)
        }
    },
    extraReducers: (builder => {
        builder.addCase(fetchCareerEventPickerPageAsync.pending, (state) => {
            state.status = 'pendingFetchCareerEventPicker'
        }),
        builder.addCase(fetchCareerEventPickerPageAsync.fulfilled, (state, action) => {
            const existingIds = new Set(state.careerEvents.map(e => e.id))
            const newCareerEvents = action.payload.filter(e => !existingIds.has(e.id))
            state.careerEvents.push(...newCareerEvents)
            state.careerEventsLoaded = true
            state.status = 'idle'
            state.hasMore = action.payload.length === state.eventParams.pageSize
        }),
        builder.addCase(fetchCareerEventPickerPageAsync.rejected, (state, action) => {
            console.log("Rejected: ", action.payload)
            state.status = 'idle'
        })
    })
})

export const {clearCareerEvents, setCareerEventPickerParams, setCareerEventPickerSearchTerm,
    setMetaData, resetPicker} = careerEventPickerSlice.actions