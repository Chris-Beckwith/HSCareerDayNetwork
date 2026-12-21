import { useCallback, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../store/configureStore";
import { fetchCareerEventPickerPageAsync, setCareerEventPickerParams } from "../../features/careerEvents/careerEventPickerSlice";

export default function useEventPicker() {
    const { careerEvents, careerEventsLoaded, status, hasMore, eventParams, metaData } = useAppSelector(state => state.careerEventPicker)
    const dispatch = useAppDispatch()

    const loadMore = useCallback(() => {
        if (status === 'idle' && hasMore) {
            dispatch(setCareerEventPickerParams({pageNumber: eventParams.pageNumber + 1}))
            dispatch(fetchCareerEventPickerPageAsync())
        }
    }, [dispatch, eventParams.pageNumber, hasMore, status])

    useEffect(() => {
        if (!careerEventsLoaded) dispatch(fetchCareerEventPickerPageAsync())
    }, [careerEventsLoaded, dispatch])

    return {
        careerEvents,
        status,
        hasMore,
        loadMore,
        eventParams,
        metaData
    }
}