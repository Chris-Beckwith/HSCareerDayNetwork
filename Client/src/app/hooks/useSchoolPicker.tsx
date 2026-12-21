import { useCallback, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../store/configureStore";
import { fetchSchoolPickerPageAsync, setSchoolPickerParams } from "../../features/school/schoolPickerSlice";

export default function useSchoolPicker() {
    const { schools, schoolsLoaded, status, hasMore, schoolParams, metaData } = useAppSelector(state => state.schoolPicker)
    const dispatch = useAppDispatch()

    const loadMore = useCallback(() => {
        if (status === 'idle' && hasMore) {
            dispatch(setSchoolPickerParams({pageNumber: schoolParams.pageNumber + 1}))
            dispatch(fetchSchoolPickerPageAsync())
        }
    }, [dispatch, hasMore, schoolParams.pageNumber, status])

    useEffect(() => {
        if (!schoolsLoaded) dispatch(fetchSchoolPickerPageAsync())
    }, [dispatch, schoolsLoaded])

    return {
        schools,
        status,
        hasMore,
        loadMore,
        schoolParams,
        metaData
    }
}