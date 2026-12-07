import axios from "axios";
import { getAuth, User } from "firebase/auth";
import { RecommendationResponse } from "../entities/RecommendedGame";
import { parseRecommendError } from "./recommend-error";

const backendAxios = axios.create({
    baseURL: "https://api-qai26z4joq-uc.a.run.app",
});

const auth = getAuth();

backendAxios.interceptors.request.use(async (config) => {
    const user: User | null = auth.currentUser;

    if (user) {
        const token = await user.getIdToken();

        config.headers = {
            ...(config.headers || {}),
            Authorization: `Bearer ${token}`,
        } as any;
    }

    return config;
});

class RecommendationClient {
    endpoint: string;

    constructor(endpoint: string = "/recommend") {
        this.endpoint = endpoint;
    }

    recommend = (favorites: string[], topGenres: string[] = []) => {
        const body: { favorites: string[]; topGenres?: string[] } = { favorites };
        if (topGenres.length > 0) body.topGenres = topGenres;

        return backendAxios
            .post<RecommendationResponse>(this.endpoint, body)
            .then((res) => res.data)
            .catch((error: unknown) => {
                throw parseRecommendError(error);
            });
    };
}

export default new RecommendationClient();