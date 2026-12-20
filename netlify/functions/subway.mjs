export default async () => {
    const apiKey = process.env.SUBWAY_API_KEY;
    if (!apiKey) {
        return Response.json(
            { error: "Netlify 환경변수에 SUBWAY_API_KEY가 없습니다." },
            { status: 500 }
        );
    }

    const station = encodeURIComponent("구리");
    const apiUrl = `http://swopenAPI.seoul.go.kr/api/subway/${encodeURIComponent(apiKey)}/json/realtimeStationArrival/0/20/${station}`;

    try {
        const res = await fetch(apiUrl);
        const data = await res.json();
        const list = data?.realtimeArrivalList ?? [];

        // 8호선(1008)이면서 별내·다산·동구릉 방면 열차만 필터링
        const trains = list
            .filter((t) => {
                const isLine8 = String(t.subwayId) === "1008";
                const dir = `${t.trainLineNm ?? ""} ${t.statnNm ?? ""}`;
                const towardDasan =
                    dir.includes("별내") ||
                    dir.includes("다산") ||
                    dir.includes("동구릉");
                return isLine8 && towardDasan;
            })
            .map((t) => ({
                trainLineNm: t.trainLineNm, // 예: 별내행 - 동구릉방면
                arvlMsg2: t.arvlMsg2,       // 예: 3분 20초 후 / 구리 도착
                arvlMsg3: t.arvlMsg3,       // 현재 열차 위치
                barvlDt: Number(t.barvlDt) || 0, // 도착 예정(초)
                updnLine: t.updnLine
            }))
            .sort((a, b) => a.barvlDt - b.barvlDt);

        return Response.json({ trains, updatedAt: new Date().toISOString() });
    } catch (err) {
        return Response.json(
            { error: "지하철 실시간 정보를 불러오지 못했습니다." },
            { status: 500 }
        );
    }
};